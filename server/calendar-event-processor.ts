/**
 * Calendar Event Processor
 * 
 * Processes Google Calendar events and creates/updates bookings in the database.
 * Triggers WhatsApp notifications for new bookings.
 */

import { storage } from './storage';

// Dynamic imports to avoid circular dependencies
let parseEventToBookingFn: any;
let computeBookingDateTimeFn: any;
let sendBookingConfirmationFn: any;
let sendInitialConfirmationFn: any;

async function ensureImports() {
  if (!parseEventToBookingFn) {
    const utils = await import('./calendar-sync-utils');
    parseEventToBookingFn = utils.parseEventToBooking;
    computeBookingDateTimeFn = utils.computeBookingDateTime;
  }
  if (!sendBookingConfirmationFn) {
    const whatsapp = await import('./whatsapp-service');
    sendBookingConfirmationFn = whatsapp.sendBookingConfirmation;
  }
  if (!sendInitialConfirmationFn) {
    const confirmation = await import('./confirmation-service');
    sendInitialConfirmationFn = confirmation.sendInitialConfirmation;
  }
}

/**
 * Parse show date and time from calendar event
 * Converts Google Calendar UTC times to Asia/Kolkata timezone
 */
function parseShowDateTime(startDateTime: string, endDateTime: string): {
  showDate: string;
  showStartTime: string;
  showEndTime: string;
} {
  try {
    // Parse UTC times from Google Calendar
    const startUTC = new Date(startDateTime);
    const endUTC = new Date(endDateTime);

    // Convert to Asia/Kolkata timezone (UTC+5:30)
    // Using toLocaleString with Asia/Kolkata timezone
    const startIST = new Date(startUTC.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const endIST = new Date(endUTC.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));

    // Format date as YYYY-MM-DD in IST
    const year = startIST.getFullYear();
    const month = String(startIST.getMonth() + 1).padStart(2, '0');
    const day = String(startIST.getDate()).padStart(2, '0');
    const showDate = `${year}-${month}-${day}`;

    // Format times as HH:MM in IST
    const startHours = String(startIST.getHours()).padStart(2, '0');
    const startMinutes = String(startIST.getMinutes()).padStart(2, '0');
    const showStartTime = `${startHours}:${startMinutes}`;

    const endHours = String(endIST.getHours()).padStart(2, '0');
    const endMinutes = String(endIST.getMinutes()).padStart(2, '0');
    const showEndTime = `${endHours}:${endMinutes}`;

    console.log(`🌍 Timezone conversion: UTC ${startDateTime} → IST ${showDate} ${showStartTime}`);

    return { showDate, showStartTime, showEndTime };
  } catch (error) {
    console.error('Error parsing show date/time:', error);
    // Return defaults in IST
    const now = new Date();
    const nowIST = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const year = nowIST.getFullYear();
    const month = String(nowIST.getMonth() + 1).padStart(2, '0');
    const day = String(nowIST.getDate()).padStart(2, '0');

    return {
      showDate: `${year}-${month}-${day}`,
      showStartTime: '15:00',
      showEndTime: '16:00'
    };
  }
}

/**
 * Process a single calendar event
 * Creates or updates booking and triggers WhatsApp notification
 */
export async function processCalendarEvent(event: any): Promise<{
  success: boolean;
  bookingId?: string;
  action: 'created' | 'updated' | 'skipped';
  error?: string;
}> {
  const startTime = Date.now();

  // Ensure imports are loaded
  await ensureImports();

  try {
    console.log(`Processing event: ${event.id} - ${event.summary}`);

    // Handle cancelled events
    if (event.status === 'cancelled') {
      console.log(`Event ${event.id} is cancelled, processing cancellation...`);

      // Find the booking associated with this event
      console.log(`🔍 Looking for booking with googleEventId: ${event.id}`);
      const existingBooking = await storage.getBookingByGoogleEventId(event.id);

      if (existingBooking && existingBooking.phoneNumber) {
        console.log(`✅ Found booking ${existingBooking.id} for cancelled event`);
        // Send cancellation notification to TurboDev
        try {
          const { sendCancellationToTurboDev } = await import('./turbodev-webhook-service');
          await sendCancellationToTurboDev(existingBooking as any);
          console.log(`✅ Cancellation notification sent for booking ${existingBooking.id}`);
        } catch (error) {
          console.error(`❌ Failed to send cancellation notification:`, error);
        }
      } else {
        console.log(`❌ No booking found for cancelled event ${event.id}`);
        console.log(`   Searched for googleEventId: ${event.id}`);
      }

      return { success: true, action: 'cancelled' };
    }

    // Skip events without date/time
    if (!event.start?.dateTime || !event.end?.dateTime) {
      console.log(`Event ${event.id} has no date/time, skipping`);
      return { success: true, action: 'skipped' };
    }

    // Check if event was already processed
    const existingByEventId = await storage.getBookingByGoogleEventId(event.id);
    if (existingByEventId) {
      // Once a booking is created, don't update it from calendar changes
      console.log(`Booking ${existingByEventId.id} already exists for event ${event.id}, skipping update`);
      return {
        success: true,
        bookingId: existingByEventId.id,
        action: 'skipped'
      };
    }

    // Parse event data
    const bookingData = await parseEventToBookingFn(event.summary || '', event.description || '');

    if (!bookingData) {
      console.log(`Could not parse booking data from event: ${event.summary}`);
      return { success: false, action: 'skipped', error: 'Could not parse event data' };
    }

    // Validate phone number if present
    if (bookingData.phone && !/^\d{10}$/.test(bookingData.phone)) {
      console.log(`Invalid phone number in event: ${bookingData.phone}`);
      return { success: false, action: 'skipped', error: 'Invalid phone number' };
    }

    // Compute booking date and time slot
    const { bookingDate, timeSlot } = computeBookingDateTimeFn(
      event.start.dateTime,
      event.end.dateTime
    );

    // Parse show date and time for reminder system
    const { showDate, showStartTime, showEndTime } = parseShowDateTime(
      event.start.dateTime,
      event.end.dateTime
    );

    // Check for duplicate by phone + date + slot
    let existingBooking = null;
    if (bookingData.phone) {
      existingBooking = await storage.getBookingByPhoneDateAndSlot(
        bookingData.phone,
        bookingDate,
        timeSlot
      );
    }

    if (existingBooking) {
      // Link event to existing booking
      await storage.markEventProcessed(event.id, existingBooking.id);

      // Update if not locked
      if (!existingBooking.isLocked) {
        const result = await updateExistingBooking(existingBooking.id, event);

        await storage.logSyncOperation({
          operation: 'process_event',
          status: 'success',
          details: `Linked and updated existing booking: ${event.summary}`,
          eventId: event.id,
          bookingId: result.bookingId,
          durationMs: Date.now() - startTime,
        });

        return result;
      }

      return {
        success: true,
        bookingId: existingBooking.id,
        action: 'skipped'
      };
    }

    // Create new booking
    const booking = await storage.createBooking({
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
      googleEventId: event.id, // Link to Google event

      // Reminder system fields
      confirmationSent: false,
      reminderDayBeforeSent: false,
      reminderOneHourSent: false,
      reminderHalfHourSent: false,
      bookingCreatedAt: new Date().toISOString(),
      showDate,
      showStartTime,
      showEndTime,
    });

    console.log(`✅ Created booking ${booking.id} from event ${event.id}`);

    // Send immediate confirmation via new confirmation service (non-blocking)
    if (bookingData.phone) {
      // Fire and forget - don't wait for confirmation to complete
      sendInitialConfirmationFn(booking.id).catch((confirmationError: any) => {
        console.error('Confirmation failed:', confirmationError);
        // Don't fail the booking creation if confirmation fails
      });
    }

    // Log successful creation
    await storage.logSyncOperation({
      operation: 'process_event',
      status: 'success',
      details: `Created booking from event: ${event.summary}`,
      eventId: event.id,
      bookingId: booking.id,
      durationMs: Date.now() - startTime,
    });

    return {
      success: true,
      bookingId: booking.id,
      action: 'created',
    };

  } catch (error: any) {
    console.error(`Error processing event ${event.id}:`, error);

    await storage.logSyncOperation({
      operation: 'process_event',
      status: 'error',
      details: `Failed to process event: ${event.summary}`,
      eventId: event.id,
      errorMessage: error.message,
      durationMs: Date.now() - startTime,
    });

    return {
      success: false,
      action: 'skipped',
      error: error.message,
    };
  }
}

/**
 * Update an existing booking from event data
 */
async function updateExistingBooking(bookingId: string, event: any): Promise<{
  success: boolean;
  bookingId: string;
  action: 'updated';
}> {
  try {
    const bookingData = await parseEventToBookingFn(event.summary || '', event.description || '');

    if (!bookingData) {
      return { success: true, bookingId, action: 'updated' };
    }

    const updateData: any = { updatedAt: new Date() };

    // Update payment amounts if parsed
    if (bookingData.totalAmount > 0) {
      updateData.totalAmount = bookingData.totalAmount;
      updateData.cashAmount = bookingData.cashAmount;
      updateData.upiAmount = bookingData.upiAmount;
    }

    // Update guests if different
    const existing = await storage.getBookingById(bookingId);
    if (existing && bookingData.guests !== existing.guests) {
      updateData.guests = bookingData.guests;
    }

    // Update customer name if existing is generic
    if (existing) {
      const isGenericName = !existing.customerName ||
        ['Walk-in', 'Guest', 'Customer'].includes(existing.customerName.trim());
      if (isGenericName && bookingData.customerName !== 'Walk-in') {
        updateData.customerName = bookingData.customerName;
      }
    }

    // Update phone if not present
    if (existing && !existing.phoneNumber && bookingData.phone) {
      updateData.phoneNumber = bookingData.phone;
    }

    // Update theatre name if changed
    if (existing && bookingData.theatreName !== existing.theatreName) {
      updateData.theatreName = bookingData.theatreName;
    }

    // Only update if we have changes
    if (Object.keys(updateData).length > 1) { // More than just updatedAt
      await storage.updateBooking(bookingId, updateData);
      console.log(`Updated booking ${bookingId} from event ${event.id}`);
    }

    return {
      success: true,
      bookingId,
      action: 'updated',
    };

  } catch (error) {
    console.error(`Error updating booking ${bookingId}:`, error);
    return {
      success: true,
      bookingId,
      action: 'updated',
    };
  }
}
