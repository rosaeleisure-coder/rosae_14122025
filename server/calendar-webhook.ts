/**
 * Google Calendar Webhook Handler for Real-time Sync
 *
 * This module handles Google Calendar push notifications and processes
 * new booking events to automatically sync with the database and trigger
 * WhatsApp notifications via TurboDev API.
 */

import { Request, Response } from 'express';
import { getCalendarClient } from './google';
import { storage } from './storage';
import { syncGoogleCalendarToBookings } from './calendar-sync';
import axios from 'axios';

// Interface for webhook payload
interface CalendarWebhookPayload {
  kind: string;
  id: string;
  resourceId: string;
  resourceUri: string;
  channelId: string;
  channelToken?: string;
  channelExpiration?: string;
  messageNumber?: string;
  state?: string;
  syncToken?: string;
}

// Interface for TurboDev API response
interface TurboDevResponse {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Process a single calendar event and create/update booking
 */
async function processCalendarEvent(eventId: string, calendarId: string = 'primary'): Promise<boolean> {
  try {
    console.log(`Processing calendar event: ${eventId}`);

    const calendar = await getCalendarClient();
    if (!calendar) {
      console.error('Calendar client not available');
      return false;
    }

    // Fetch the specific event
    const eventResponse = await calendar.events.get({
      calendarId,
      eventId,
      singleEvents: true,
    });

    const event = eventResponse.data;
    console.log(`Fetched event: ${event.summary}`);

    // Check if this is a new event (not already processed)
    // Use eventId as a unique identifier to prevent duplicates
    const existingEvent = await storage.getCalendarEventByBookingId(eventId);
    if (existingEvent) {
      console.log(`Event ${eventId} already processed, skipping`);
      return true;
    }

    // Parse event to booking data using the existing parsing logic
    const bookingData = parseEventToBooking(event.summary || '', event.description || '');

    if (!bookingData) {
      console.log(`Could not parse booking data from event: ${event.summary}`);
      return false;
    }

    // Validate phone number
    if (bookingData.phone && !/^\d{10}$/.test(bookingData.phone)) {
      console.log(`Invalid phone number in event: ${event.summary}`);
      return false;
    }

    // Compute booking date and time slot
    const { bookingDate, timeSlot } = computeBookingDateTime(
      event.start?.dateTime || event.start?.date || '',
      event.end?.dateTime || event.end?.date || ''
    );

    // Check for existing booking by phone + date + time slot to avoid duplicates
    let existingBooking = null;
    if (bookingData.phone) {
      existingBooking = await storage.getBookingByPhoneDateAndSlot(bookingData.phone, bookingDate, timeSlot);
    }

    let result;
    if (existingBooking) {
      // Update existing booking with new information
      console.log(`Updating existing booking for ${bookingData.customerName}`);

      const updateData: any = { updatedAt: new Date().toISOString() };

      // Update payment amounts if different
      if (bookingData.totalAmount > 0) {
        updateData.totalAmount = bookingData.totalAmount;
        updateData.cashAmount = bookingData.cashAmount;
        updateData.upiAmount = bookingData.upiAmount;
      }

      // Update other fields if changed
      if (bookingData.guests !== existingBooking.guests) {
        updateData.guests = bookingData.guests;
      }

      // Update customer name if existing is generic
      const isGenericName = !existingBooking.customerName ||
        ['Walk-in', 'Guest', 'Customer'].includes(existingBooking.customerName.trim());
      if (isGenericName && bookingData.customerName !== 'Walk-in') {
        updateData.customerName = bookingData.customerName;
      }

      // Update phone if not present
      if (!existingBooking.phoneNumber && bookingData.phone) {
        updateData.phoneNumber = bookingData.phone;
      }

      // Update theatre name if changed
      if (bookingData.theatreName !== existingBooking.theatreName) {
        updateData.theatreName = bookingData.theatreName;
      }

      // Only update if there are changes
      if (Object.keys(updateData).length > 1) { // More than just updatedAt
        result = await storage.updateBooking(existingBooking.id, updateData);
        console.log(`Updated booking ${existingBooking.id} for ${bookingData.customerName}`);
      } else {
        result = { booking: existingBooking };
      }
    } else {
      // Create new booking
      console.log(`Creating new booking for ${bookingData.customerName}`);

      result = await storage.upsertBooking({
        theatreName: bookingData.theatreName,
        timeSlot,
        guests: bookingData.guests,
        customerName: bookingData.customerName,
        phoneNumber: bookingData.phone || null,
        totalAmount: bookingData.totalAmount,
        cashAmount: bookingData.cashAmount,
        upiAmount: bookingData.upiAmount,
        snacksAmount: 0,
        snacksCash: 0,
        snacksUpi: 0,
        bookingDate,
        isEighteenPlus: true,
        visited: true,
        repeatCount: 0,
        createdBy: null, // System-generated
      });
    }

    // Store calendar event reference to prevent future duplicates
    await storage.createCalendarEvent({
      bookingId: result.booking.id,
      title: event.summary || 'Calendar Event',
      description: event.description,
      startTime: event.start?.dateTime || event.start?.date || '',
      endTime: event.end?.dateTime || event.end?.date || '',
      location: event.location,
      status: 'confirmed',
    });

    console.log(`Successfully processed booking: ${result.booking.customerName} (${result.action || 'processed'})`);
    return true;

  } catch (error) {
    console.error('Error processing calendar event:', error);
    return false;
  }
}

/**
 * Send WhatsApp message via TurboDev API
 */
async function sendWhatsAppMessage(phoneNumber: string, message: string): Promise<boolean> {
  try {
    const turboDevUrl = process.env.TURBODEV_API_URL;
    const turboDevToken = process.env.TURBODEV_API_TOKEN;

    if (!turboDevUrl || !turboDevToken) {
      console.error('TurboDev API credentials not configured');
      return false;
    }

    // Format phone number (ensure it starts with country code)
    let formattedPhone = phoneNumber;
    if (!formattedPhone.startsWith('+91') && formattedPhone.length === 10) {
      formattedPhone = `+91${formattedPhone}`;
    }

    const payload = {
      to: formattedPhone,
      message: message,
      type: 'text'
    };

    const response = await axios.post(turboDevUrl, payload, {
      headers: {
        'Authorization': `Bearer ${turboDevToken}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000 // 10 second timeout
    });

    const result: TurboDevResponse = response.data;

    if (result.success) {
      console.log(`WhatsApp message sent successfully to ${formattedPhone}, messageId: ${result.messageId}`);
      return true;
    } else {
      console.error(`Failed to send WhatsApp message: ${result.error}`);
      return false;
    }

  } catch (error) {
    console.error('Error sending WhatsApp message:', error);
    return false;
  }
}

/**
 * Handle Google Calendar webhook notifications
 */
export async function handleCalendarWebhook(req: Request, res: Response): Promise<void> {
  try {
    const payload: CalendarWebhookPayload = req.body;
    console.log('Received calendar webhook:', {
      kind: payload.kind,
      id: payload.id,
      resourceId: payload.resourceId,
      messageNumber: payload.messageNumber,
      state: payload.state
    });

    // Verify this is a valid Google Calendar notification
    if (payload.kind !== 'api#channel') {
      console.log('Invalid webhook payload kind:', payload.kind);
      res.status(400).send('Invalid payload');
      return;
    }

    // Check if this is a sync token update or actual event change
    if (payload.syncToken) {
      console.log('Received sync token update, no action needed');
      res.status(200).send('Sync token acknowledged');
      return;
    }

    // For actual event changes, we need to fetch the changed events
    // Google doesn't send the actual event data in the webhook, just notification
    const calendar = await getCalendarClient();
    if (!calendar) {
      console.error('Calendar client not available for webhook processing');
      res.status(500).send('Calendar client unavailable');
      return;
    }

    // Get recent events to find what changed
    // This is a simplified approach - in production you might want to use sync tokens
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    const eventsResponse = await calendar.events.list({
      calendarId: 'primary',
      timeMin: oneHourAgo.toISOString(),
      timeMax: now.toISOString(),
      singleEvents: true,
      orderBy: 'updated',
      maxResults: 10
    });

    const events = eventsResponse.data.items || [];

    // Process each recent event
    let processedCount = 0;
    for (const event of events) {
      if (event.id && event.updated && new Date(event.updated) > oneHourAgo) {
        const success = await processCalendarEvent(event.id);

        if (success && event.summary) {
          // Try to extract phone number from event for WhatsApp notification
          const bookingData = parseEventToBooking(event.summary, event.description || '');

          if (bookingData?.phone) {
            const eventDate = new Date(event.start?.dateTime || event.start?.date || '');
            const formattedDate = eventDate.toLocaleDateString('en-IN', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            });

            const message = `🎭 *Welcome to ROSAE Theatre!*\n\nHi ${bookingData.customerName},\n\nYour booking has been confirmed! 🎉\n\n📅 *Date:* ${formattedDate}\n⏰ *Time:* ${bookingData.timeSlot}\n🏢 *Theatre:* ${bookingData.theatreName}\n👥 *Guests:* ${bookingData.guests}\n💰 *Amount:* ₹${bookingData.totalAmount}\n\n*Important Instructions:*\n• Please arrive 15 minutes before show time\n• Bring a valid ID proof\n• Parking available on premises\n\nFor any queries, call us at: +91-XXXXXXXXXX\n\n*Enjoy your cinematic experience!* 🎬✨`;

            const whatsappSuccess = await sendWhatsAppMessage(bookingData.phone, message);
            if (whatsappSuccess) {
              console.log(`✅ WhatsApp notification sent to ${bookingData.phone} for booking ${bookingData.customerName}`);
            } else {
              console.log(`❌ Failed to send WhatsApp notification to ${bookingData.phone}`);
            }
          } else {
            console.log(`ℹ️ No valid phone number found in event, skipping WhatsApp notification`);
          }
        }

        processedCount++;
      }
    }

    console.log(`Webhook processed ${processedCount} events`);
    res.status(200).send('Webhook processed successfully');

  } catch (error) {
    console.error('Error handling calendar webhook:', error);
    res.status(500).send('Internal server error');
  }
}

/**
 * Set up Google Calendar watch channel
 */
export async function setupCalendarWatch(calendarId: string = 'primary'): Promise<boolean> {
  try {
    const calendar = await getCalendarClient();
    if (!calendar) {
      console.error('Calendar client not available for watch setup');
      return false;
    }

    // Generate unique channel ID
    const channelId = `rosae-calendar-watch-${Date.now()}`;

    // Set up watch channel
    const expiration = Date.now() + (24 * 60 * 60 * 1000); // 24 hours from now
    const watchResponse = await calendar.events.watch({
      calendarId,
      requestBody: {
        id: channelId,
        type: 'webhook',
        address: `${process.env.BASE_URL || 'https://your-domain.com'}/api/calendar/webhook`,
        token: 'rosae-calendar-sync',
        expiration: expiration.toString()
      }
    });

    console.log('Calendar watch channel established:', watchResponse.data);
    return true;

  } catch (error) {
    console.error('Error setting up calendar watch:', error);
    return false;
  }
}

/**
 * Stop calendar watch channel
 */
export async function stopCalendarWatch(channelId: string, resourceId: string): Promise<boolean> {
  try {
    const calendar = await getCalendarClient();
    if (!calendar) {
      console.error('Calendar client not available for watch stop');
      return false;
    }

    await calendar.channels.stop({
      requestBody: {
        id: channelId,
        resourceId: resourceId
      }
    });

    console.log('Calendar watch channel stopped');
    return true;

  } catch (error) {
    console.error('Error stopping calendar watch:', error);
    return false;
  }
}

// Helper functions (duplicated from calendar-sync.ts for now)
function parseEventToBooking(summary: string, description: string = ''): any {
  // Simplified version - you can import the full function from calendar-sync.ts
  const fullText = (summary + '\n' + description).trim();

  // Basic parsing logic
  const lines = fullText.split('\n').map(line => line.trim()).filter(line => line);

  if (lines.length === 0) return null;

  // Extract theatre name
  let theatreName = lines[0].split(/\s+/)[0] || 'Screen-1';

  // Extract customer name and phone
  let customerName = 'Walk-in';
  let phone: string | undefined;
  let guests = 2;
  let totalAmount = 0;
  let cashAmount = 0;
  let upiAmount = 0;

  for (const line of lines) {
    // Extract guests
    const guestMatch = line.match(/(\d+)\s*guests?/i);
    if (guestMatch) {
      guests = parseInt(guestMatch[1], 10);
    }

    // Extract phone
    const phoneMatch = line.match(/(\d{10})/);
    if (phoneMatch) {
      phone = phoneMatch[1];
    }

    // Extract customer name
    if (line.toLowerCase().includes('booking:')) {
      const bookingMatch = line.match(/booking:\s*(.+?)(?:\s+paid|$)/i);
      if (bookingMatch) {
        customerName = bookingMatch[1].trim();
      }
    }

    // Extract payment
    const paymentMatch = line.match(/paid:\s*(\d+(?:\.\d+)?)/i);
    if (paymentMatch) {
      const amount = parseFloat(paymentMatch[1]);
      if (line.toLowerCase().includes('cash')) {
        cashAmount = amount;
      } else {
        upiAmount = amount;
      }
      totalAmount = cashAmount + upiAmount;
    }
  }

  return {
    theatreName,
    customerName,
    guests,
    phone,
    totalAmount,
    cashAmount,
    upiAmount
  };
}

function computeBookingDateTime(startTime: string, endTime: string): { bookingDate: string; timeSlot: string } {
  const startIso = String(startTime);
  const endIso = String(endTime);
  const bookingDate = startIso.slice(0, 10);
  const startTimeStr = startIso.slice(11, 16);
  const endTimeStr = endIso.slice(11, 16);
  const timeSlot = `${startTimeStr}-${endTimeStr}`;
  return { bookingDate, timeSlot };
}