/**
 * Google Calendar Webhook Handler
 * 
 * Processes incoming Google Calendar push notifications and syncs events to bookings.
 */

import { Request, Response } from 'express';
import { getCalendarClient } from './google';
import { storage } from './storage';

// Dynamic import to avoid circular dependencies
let processCalendarEventFn: any;

async function ensureImports() {
  if (!processCalendarEventFn) {
    const processor = await import('./calendar-event-processor');
    processCalendarEventFn = processor.processCalendarEvent;
  }
}

/**
 * Handle incoming Google Calendar webhook notification
 * Responds quickly (< 3 seconds) and processes events asynchronously
 */
export async function handleCalendarWebhook(req: Request, res: Response): Promise<void> {
  const startTime = Date.now();
  
  try {
    // Extract headers
    const channelId = req.headers['x-goog-channel-id'] as string;
    const resourceId = req.headers['x-goog-resource-id'] as string;
    const resourceState = req.headers['x-goog-resource-state'] as string;
    const messageNumber = req.headers['x-goog-message-number'] as string;

    console.log('Received calendar webhook:', {
      channelId,
      resourceId,
      resourceState,
      messageNumber,
    });

    // Validate webhook request
    if (!channelId || !resourceId) {
      console.warn('Invalid webhook request: missing headers');
      res.status(400).send('Invalid request');
      return;
    }

    // Verify channel ID matches active channel
    const activeChannel = await storage.getActiveWatchChannel();
    if (!activeChannel || activeChannel.channelId !== channelId) {
      console.warn('Webhook from unknown channel:', channelId);
      res.status(404).send('Unknown channel');
      return;
    }

    // Respond immediately to Google (must be < 3 seconds)
    res.status(200).send('OK');

    // Process events asynchronously
    setImmediate(async () => {
      try {
        await processWebhookAsync(activeChannel.channelId, activeChannel.syncToken);
      } catch (error) {
        console.error('Error in async webhook processing:', error);
      }
    });

  } catch (error: any) {
    console.error('Error handling calendar webhook:', error);
    
    // Still respond with 200 to prevent Google from retrying
    res.status(200).send('OK');
    
    // Log error
    await storage.logSyncOperation({
      operation: 'webhook_received',
      status: 'error',
      details: 'Failed to handle webhook',
      errorMessage: error.message,
      durationMs: Date.now() - startTime,
    });
  }
}

/**
 * Process webhook asynchronously after responding to Google
 */
async function processWebhookAsync(channelId: string, syncToken?: string): Promise<void> {
  const startTime = Date.now();
  
  // Ensure imports are loaded
  await ensureImports();
  
  try {
    console.log('Processing webhook asynchronously...');

    // Fetch changed events using sync token
    const { events, nextSyncToken } = await fetchChangedEvents(syncToken);

    console.log(`Fetched ${events.length} changed events`);

    // Process each event
    let processed = 0;
    let failed = 0;

    for (const event of events) {
      try {
        await processCalendarEventFn(event);
        processed++;
      } catch (error: any) {
        console.error(`Failed to process event ${event.id}:`, error);
        failed++;
        
        // Log individual event processing error
        await storage.logSyncOperation({
          operation: 'process_event',
          status: 'error',
          details: `Failed to process event: ${event.summary}`,
          eventId: event.id,
          errorMessage: error.message,
        });
      }
    }

    // Update sync token
    if (nextSyncToken) {
      await storage.updateSyncToken(channelId, nextSyncToken);
      console.log('Sync token updated');
    }

    // Log successful processing
    await storage.logSyncOperation({
      operation: 'webhook_processed',
      status: 'success',
      details: `Processed ${processed} events, ${failed} failed`,
      durationMs: Date.now() - startTime,
    });

    console.log(`Webhook processing complete: ${processed} processed, ${failed} failed`);

  } catch (error: any) {
    console.error('Error in async webhook processing:', error);
    
    await storage.logSyncOperation({
      operation: 'webhook_processed',
      status: 'error',
      details: 'Failed to process webhook asynchronously',
      errorMessage: error.message,
      durationMs: Date.now() - startTime,
    });
  }
}

/**
 * Fetch changed events from Google Calendar using sync token
 */
async function fetchChangedEvents(syncToken?: string): Promise<{
  events: any[];
  nextSyncToken?: string;
}> {
  try {
    const calendar = await getCalendarClient();
    if (!calendar) {
      throw new Error('Calendar client not available');
    }

    const params: any = {
      calendarId: 'primary',
      singleEvents: true,
      maxResults: 100,
    };

    if (syncToken) {
      // Use sync token for incremental sync
      params.syncToken = syncToken;
      console.log('Fetching events with sync token');
    } else {
      // First sync: fetch events from last hour
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      params.timeMin = oneHourAgo.toISOString();
      params.orderBy = 'updated';
      console.log('Fetching events from last hour (no sync token)');
    }

    const response = await calendar.events.list(params);
    
    const events = response.data.items || [];
    const nextSyncToken = response.data.nextSyncToken || undefined;

    console.log(`Fetched ${events.length} events, nextSyncToken: ${nextSyncToken ? 'yes' : 'no'}`);

    return {
      events,
      nextSyncToken,
    };

  } catch (error: any) {
    console.error('Error fetching changed events:', error);
    
    // If sync token is invalid, fetch without it
    if (error.code === 410 && syncToken) {
      console.log('Sync token expired, fetching without token');
      return fetchChangedEvents();
    }
    
    throw error;
  }
}

/**
 * Validate webhook request headers
 */
export function validateWebhookRequest(headers: any): boolean {
  const channelId = headers['x-goog-channel-id'];
  const resourceId = headers['x-goog-resource-id'];
  
  return !!(channelId && resourceId);
}
