/**
 * Google Calendar Watch Channel Manager
 *
 * This module manages the lifecycle of Google Calendar watch channels,
 * including setup, renewal, and cleanup of push notification subscriptions.
 */

import { getCalendarClient } from "./google";
import { storage } from "./storage";

// Interface for watch channel data
interface WatchChannel {
  channelId: string;
  resourceId: string;
  calendarId: string;
  expiration: number;
  syncToken?: string;
}

// Renewal timer reference
let renewalTimer: NodeJS.Timeout | null = null;

/**
 * Set up a new Google Calendar watch channel
 */
export async function setupCalendarWatch(
  calendarId: string = "primary",
): Promise<boolean> {
  try {
    console.log("Setting up Google Calendar watch channel...");

    const calendar = await getCalendarClient();
    if (!calendar) {
      console.error("Calendar client not available");
      return false;
    }

    // Stop any existing watch channel first
    const existingChannel = await storage.getActiveWatchChannel();
    if (existingChannel) {
      await stopCalendarWatch();
    }

    // Generate unique channel ID
    const channelId = `rosae-calendar-watch-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Calculate expiration (24 hours from now)
    const expiration = Date.now() + 24 * 60 * 60 * 1000;

    // Get base URL for webhook
    const baseUrl =
      process.env.BASE_URL || process.env.VERCEL_URL || "http://localhost:5000";
    const webhookUrl = `${baseUrl}/api/calendar/webhook`;

    console.log("Setting up watch channel with webhook URL:", webhookUrl);

    // Google Calendar API requires HTTPS for webhooks
    if (!webhookUrl.startsWith("https://")) {
      console.warn(
        "⚠️  Calendar watch requires HTTPS webhook URL. Skipping in development.",
      );
      console.warn(
        "   To enable: Use ngrok (ngrok http 5000) and set BASE_URL in .env",
      );
      return false;
    }

    // Set up watch channel
    const watchResponse = await calendar.events.watch({
      calendarId,
      requestBody: {
        id: channelId,
        type: "webhook",
        address: webhookUrl,
        token: "rosae-calendar-sync-v1",
        expiration: expiration.toString(),
      },
    });

    const watchData = watchResponse.data;
    console.log("Watch channel established successfully:", {
      channelId: watchData.id,
      resourceId: watchData.resourceId,
      expiration: watchData.expiration,
    });

    // Store the watch channel info in database
    await storage.saveWatchChannel({
      channelId: watchData.id!,
      resourceId: watchData.resourceId!,
      calendarId,
      expiration: parseInt(watchData.expiration!),
    });

    // Log sync operation
    await storage.logSyncOperation({
      operation: 'watch_channel_created',
      status: 'success',
      details: `Watch channel created: ${watchData.id}`,
    });

    // Schedule renewal before expiration
    scheduleWatchRenewal();

    return true;
  } catch (error: any) {
    console.error("Error setting up calendar watch:", error);

    // Log error
    await storage.logSyncOperation({
      operation: 'watch_channel_created',
      status: 'error',
      details: 'Failed to create watch channel',
      errorMessage: error.message,
    });

    // Handle specific error cases
    if (error.code === 403) {
      console.error(
        "Permission denied. Make sure the service account has Calendar API access.",
      );
    } else if (error.code === 400) {
      console.error("Invalid request. Check webhook URL and calendar ID.");
    }

    return false;
  }
}

/**
 * Stop the current Google Calendar watch channel
 */
export async function stopCalendarWatch(): Promise<boolean> {
  const activeChannel = await storage.getActiveWatchChannel();
  
  if (!activeChannel) {
    console.log("No active watch channel to stop");
    return true;
  }

  try {
    console.log("Stopping Google Calendar watch channel...");

    const calendar = await getCalendarClient();
    if (!calendar) {
      console.error("Calendar client not available");
      return false;
    }

    await calendar.channels.stop({
      requestBody: {
        id: activeChannel.channelId,
        resourceId: activeChannel.resourceId,
      },
    });

    console.log("Watch channel stopped successfully");
    
    // Deactivate in database
    await storage.deactivateWatchChannel(activeChannel.channelId);
    
    // Log sync operation
    await storage.logSyncOperation({
      operation: 'watch_channel_stopped',
      status: 'success',
      details: `Watch channel stopped: ${activeChannel.channelId}`,
    });
    
    // Clear renewal timer
    if (renewalTimer) {
      clearTimeout(renewalTimer);
      renewalTimer = null;
    }
    
    return true;
  } catch (error: any) {
    console.error("Error stopping calendar watch:", error);
    
    // Deactivate in database even if API call failed
    if (activeChannel) {
      await storage.deactivateWatchChannel(activeChannel.channelId);
    }
    
    // Log error
    await storage.logSyncOperation({
      operation: 'watch_channel_stopped',
      status: 'error',
      details: 'Failed to stop watch channel',
      errorMessage: error.message,
    });
    
    return false;
  }
}

/**
 * Renew the current watch channel before it expires
 */
export async function renewCalendarWatch(): Promise<boolean> {
  const activeChannel = await storage.getActiveWatchChannel();
  
  if (!activeChannel) {
    console.log("No active watch channel to renew");
    return false;
  }

  console.log("Renewing Google Calendar watch channel...");

  // Stop the current channel and set up a new one
  const stopped = await stopCalendarWatch();
  if (!stopped) {
    console.warn(
      "Failed to stop existing watch channel, but proceeding with new setup",
    );
  }

  // Set up new watch channel
  return await setupCalendarWatch(activeChannel.calendarId);
}

/**
 * Get the status of the current watch channel
 */
export async function getWatchChannelStatus(): Promise<{
  isActive: boolean;
  channelId?: string;
  calendarId?: string;
  expiration?: number;
  timeUntilExpiration?: number;
  syncToken?: string;
}> {
  const activeChannel = await storage.getActiveWatchChannel();
  
  if (!activeChannel) {
    return { isActive: false };
  }

  const now = Date.now();
  const timeUntilExpiration = activeChannel.expiration - now;

  return {
    isActive: timeUntilExpiration > 0 && activeChannel.isActive,
    channelId: activeChannel.channelId,
    calendarId: activeChannel.calendarId,
    expiration: activeChannel.expiration,
    timeUntilExpiration: Math.max(0, timeUntilExpiration),
    syncToken: activeChannel.syncToken,
  };
}

/**
 * Schedule automatic renewal of the watch channel
 */
async function scheduleWatchRenewal(): Promise<void> {
  const activeChannel = await storage.getActiveWatchChannel();
  
  if (!activeChannel) return;

  // Clear any existing renewal timer
  if (renewalTimer) {
    clearTimeout(renewalTimer);
    renewalTimer = null;
  }

  // Calculate when to renew (1 hour before expiration)
  const renewalTime = activeChannel.expiration - 60 * 60 * 1000; // 1 hour before
  const delay = renewalTime - Date.now();

  if (delay > 0) {
    console.log(
      `Scheduling watch renewal in ${Math.round(delay / 1000 / 60)} minutes`,
    );

    renewalTimer = setTimeout(async () => {
      console.log("Executing scheduled watch renewal...");
      const success = await renewCalendarWatch();

      if (success) {
        console.log("Watch channel renewed successfully");
        
        // Log successful renewal
        await storage.logSyncOperation({
          operation: 'watch_channel_renewed',
          status: 'success',
          details: 'Watch channel renewed automatically',
        });
      } else {
        console.error("Failed to renew watch channel");
        
        // Log failure
        await storage.logSyncOperation({
          operation: 'watch_channel_renewed',
          status: 'error',
          details: 'Failed to renew watch channel automatically',
        });
        
        // Retry after 5 minutes
        setTimeout(() => renewCalendarWatch(), 5 * 60 * 1000);
      }
    }, delay);
  } else {
    // Already expired or expiring soon, renew immediately
    console.log(
      "Watch channel expired or expiring soon, renewing immediately...",
    );
    setTimeout(() => renewCalendarWatch(), 1000);
  }
}

/**
 * Initialize watch channel on application startup
 */
export async function initializeCalendarWatch(): Promise<void> {
  try {
    console.log("Initializing Google Calendar watch on startup...");

    // Check if watch is enabled in config
    const config = await storage.getConfig();
    const watchEnabled =
      config.integrationSettings?.calendarWatchEnabled !== false;

    if (!watchEnabled) {
      console.log("Calendar watch is disabled in configuration");
      return;
    }

    // Attempt to set up watch channel
    const success = await setupCalendarWatch();

    if (success) {
      console.log("✅ Google Calendar watch initialized successfully");
    } else {
      console.log("❌ Failed to initialize Google Calendar watch");
    }
  } catch (error) {
    console.error("Error initializing calendar watch:", error);
  }
}

/**
 * Clean up watch channel on application shutdown
 */
export async function cleanupCalendarWatch(): Promise<void> {
  console.log("Cleaning up Google Calendar watch on shutdown...");
  await stopCalendarWatch();
}

/**
 * Manual watch channel management functions for admin use
 */
export const watchManager = {
  setup: setupCalendarWatch,
  stop: stopCalendarWatch,
  renew: renewCalendarWatch,
  status: getWatchChannelStatus,
  initialize: initializeCalendarWatch,
  cleanup: cleanupCalendarWatch,
};
