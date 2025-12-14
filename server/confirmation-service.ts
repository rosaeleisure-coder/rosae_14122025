/**
 * Confirmation Service
 * 
 * Handles immediate WhatsApp confirmations when bookings are created
 * Integrates with the TurboDev webhook for WhatsApp messaging
 */

import { db } from './db';
import { bookings } from '../shared/schema';
import { eq } from 'drizzle-orm';
import axios from 'axios';


interface BookingForConfirmation {
  id: string;
  customerName: string;
  phoneNumber: string | null;
  theatreName: string;
  showDate: string | null;
  showStartTime: string | null;
  showEndTime: string | null;
  guests: number;
  totalAmount: number;
  bookingDate: string;
  timeSlot: string;
  confirmationSent: boolean;
}

/**
 * Get failure reason from error
 */
function getFailureReason(error: any): string {
  if (error.code === 'ECONNABORTED') {
    return 'Timeout: Request took longer than 30 seconds';
  } else if (error.code === 'ECONNREFUSED') {
    return 'Connection refused: TurboDev server may be down';
  } else if (error.code === 'ENOTFOUND') {
    return 'DNS error: Could not resolve TurboDev server';
  } else if (error.response) {
    return `HTTP ${error.response.status}: ${error.response.statusText}`;
  } else {
    return error.message || 'Unknown error';
  }
}

/**
 * Calculate next retry time with exponential backoff
 */
function calculateNextRetry(attempts: number): Date {
  // Exponential backoff: 5min, 15min, 1hr, 4hr, 12hr
  const delays = [5, 15, 60, 240, 720]; // minutes
  const delayMinutes = delays[Math.min(attempts, delays.length - 1)];
  const nextRetry = new Date();
  nextRetry.setMinutes(nextRetry.getMinutes() + delayMinutes);
  return nextRetry;
}

/**
 * Format phone number with country code (91 for India)
 */
function formatPhoneNumberWithCountryCode(phoneNumber: string | null): string | null {
  if (!phoneNumber) return null;

  const cleaned = phoneNumber.replace(/[\s\-\(\)]/g, '');

  if (cleaned.startsWith('91')) return cleaned;
  if (cleaned.startsWith('+91')) return cleaned.substring(1);
  if (cleaned.startsWith('0')) return '91' + cleaned.substring(1);

  return '91' + cleaned;
}

/**
 * Format time to 12-hour format with AM/PM
 */
function formatTimeTo12Hour(time24: string): string {
  try {
    // Handle formats like "14:00" or "14:00:00"
    const [hours, minutes] = time24.split(':').map(Number);

    if (isNaN(hours) || isNaN(minutes)) {
      return time24; // Return original if invalid
    }

    const period = hours >= 12 ? 'PM' : 'AM';
    const hours12 = hours % 12 || 12; // Convert 0 to 12 for midnight
    const minutesStr = minutes.toString().padStart(2, '0');

    return `${hours12}:${minutesStr} ${period}`;
  } catch (error) {
    return time24; // Return original on error
  }
}

/**
 * Extract start and end times from timeSlot (e.g., "14:00-16:00")
 */
function parseTimeSlot(timeSlot: string): { startTime: string; endTime: string } {
  try {
    const [start, end] = timeSlot.split('-').map(t => t.trim());
    return {
      startTime: formatTimeTo12Hour(start),
      endTime: formatTimeTo12Hour(end)
    };
  } catch (error) {
    return { startTime: '', endTime: '' };
  }
}

/**
 * Send WhatsApp confirmation via TurboDev webhook
 */
async function sendConfirmationWebhook(
  booking: BookingForConfirmation,
  message: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Use specific confirmation webhook URL, fallback to main TurboDev URL
    const webhookUrl = process.env.CONFIRMATION_WEBHOOK_URL ||
      process.env.TURBODEV_API_URL;

    if (!webhookUrl) {
      console.error(`❌ Configuration error: No webhook URL configured for confirmation`);
      return { success: false, error: 'Configuration error: No webhook URL configured' };
    }

    // Format phone number with country code
    const formattedPhone = formatPhoneNumberWithCountryCode(booking.phoneNumber);

    // Check MODE to determine which phone number to use
    const mode = process.env.MODE || 'Prod';
    const testPhoneNumber = process.env.TEST_PHONE_NUMBER;

    let targetPhoneNumber = formattedPhone;
    if (mode === 'Test' && testPhoneNumber) {
      targetPhoneNumber = formatPhoneNumberWithCountryCode(testPhoneNumber);
      console.log(`🧪 TEST MODE: Redirecting confirmation from ${formattedPhone} to ${targetPhoneNumber}`);
    }

    // Parse time slot to get start and end times with AM/PM
    const { startTime, endTime } = parseTimeSlot(booking.timeSlot || '');

    // Format booking date for display
    const formattedDate = formatDateForDisplay(booking.bookingDate);

    // Build comprehensive payload with all booking details
    const payload: any = {
      name: booking.customerName,
      venue: booking.theatreName,
      booking_date: formattedDate,
      start_time: startTime || (booking.showStartTime ? formatTimeTo12Hour(booking.showStartTime) : ''),
      end_time: endTime || (booking.showEndTime ? formatTimeTo12Hour(booking.showEndTime) : ''),
      guest_count: booking.guests?.toString() || '0',
      phone: formattedPhone, // Original customer phone (always included)
      location: booking.theatreName, // Using theatre name as location
    };

    // In test mode, append test number to payload
    if (mode === 'Test' && testPhoneNumber) {
      payload.test_phone = targetPhoneNumber; // The test number where message will be sent
      payload.original_phone = formattedPhone; // Keep original for reference
    }

    console.log(`📤 Sending confirmation for booking ${booking.id} to ${booking.customerName}`);
    console.log(`📍 Webhook URL: ${webhookUrl}`);
    console.log(`   Original Phone: ${booking.phoneNumber} → ${formattedPhone}`);
    console.log(`   Target Phone: ${targetPhoneNumber}`);
    console.log(`   Mode: ${mode}`);
    console.log(`   Payload:`, JSON.stringify(payload, null, 2));

    const response = await axios.post(webhookUrl, payload, {
      headers: {
        'Content-Type': 'application/json',
        'book': 'new' // Indicate this is a new booking confirmation
      },
      timeout: 30000 // 30 second timeout (increased from 10s)
    });

    if (response.status >= 200 && response.status < 300) {
      console.log(`✅ Confirmation sent successfully for booking ${booking.id}`);
      return { success: true };
    } else {
      const errorMsg = `HTTP ${response.status}: ${response.statusText}`;
      console.error(`❌ Confirmation failed with status ${response.status} for booking ${booking.id}`);
      return { success: false, error: errorMsg };
    }
  } catch (error: any) {
    const errorMsg = getFailureReason(error);
    if (error.code === 'ECONNABORTED') {
      console.error(`❌ Error sending confirmation for booking ${booking.id}: Request timeout after 30s`);
    } else if (error.code === 'ECONNREFUSED') {
      console.error(`❌ Error sending confirmation for booking ${booking.id}: Connection refused - server may be down`);
    } else {
      console.error(`❌ Error sending confirmation for booking ${booking.id}:`, error.message);
    }
    return { success: false, error: errorMsg };
  }
}

/**
 * Format date for user-friendly display
 */
function formatDateForDisplay(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch (error) {
    return dateString;
  }
}

/**
 * Format time for user-friendly display
 */
function formatTimeForDisplay(timeString: string): string {
  try {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const min = minutes || '00';

    if (hour === 0) {
      return `12:${min} AM`;
    } else if (hour < 12) {
      return `${hour}:${min} AM`;
    } else if (hour === 12) {
      return `12:${min} PM`;
    } else {
      return `${hour - 12}:${min} PM`;
    }
  } catch (error) {
    return timeString;
  }
}

/**
 * Send initial confirmation when booking is created
 */
export async function sendInitialConfirmation(bookingId: string): Promise<boolean> {
  try {
    console.log(`🔄 Sending initial confirmation for booking ${bookingId}`);

    // Get booking details including tracking fields
    const booking = await db
      .select({
        id: bookings.id,
        customerName: bookings.customerName,
        phoneNumber: bookings.phoneNumber,
        theatreName: bookings.theatreName,
        showDate: bookings.showDate,
        showStartTime: bookings.showStartTime,
        showEndTime: bookings.showEndTime,
        guests: bookings.guests,
        timeSlot: bookings.timeSlot,
        totalAmount: bookings.totalAmount,
        bookingDate: bookings.bookingDate,
        confirmationSent: bookings.confirmationSent,
        confirmationAttempts: bookings.confirmationAttempts
      })
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (booking.length === 0) {
      console.error(`❌ Booking ${bookingId} not found for confirmation`);
      return false;
    }

    const bookingData = booking[0];

    // Skip if already sent or no phone number
    if (bookingData.confirmationSent) {
      console.log(`⏭️  Confirmation already sent for booking ${bookingId}`);
      return true;
    }

    if (!bookingData.phoneNumber) {
      console.log(`⏭️  Skipping confirmation for booking ${bookingId}: no phone number`);
      return true;
    }

    const timeFormatted = formatTimeForDisplay(bookingData.showStartTime || '15:00');
    const dateFormatted = formatDateForDisplay(bookingData.showDate || bookingData.bookingDate);

    const message = `Hi ${bookingData.customerName}, your booking at ${bookingData.theatreName} is confirmed for ${dateFormatted} at ${timeFormatted}. Total: ₹${bookingData.totalAmount}. Thank you! - Rosae`;

    const result = await sendConfirmationWebhook(bookingData, message);
    const attempts = (bookingData.confirmationAttempts || 0) + 1;

    if (result.success) {
      // Mark confirmation as sent and reset tracking fields
      await db
        .update(bookings)
        .set({
          confirmationSent: true,
          confirmationAttempts: attempts,
          confirmationLastAttempt: new Date().toISOString(),
          confirmationFailureReason: null,
          confirmationNextRetry: null
        })
        .where(eq(bookings.id, bookingId));

      console.log(`✅ Initial confirmation sent for booking ${bookingId}`);
      return true;
    } else {
      // Track failure and schedule retry
      const nextRetry = calculateNextRetry(attempts);

      await db
        .update(bookings)
        .set({
          confirmationSent: false,
          confirmationAttempts: attempts,
          confirmationLastAttempt: new Date().toISOString(),
          confirmationFailureReason: result.error || 'Unknown error',
          confirmationNextRetry: nextRetry.toISOString()
        })
        .where(eq(bookings.id, bookingId));

      console.error(`❌ Failed to send initial confirmation for booking ${bookingId} (attempt ${attempts})`);
      console.log(`⏰ Next retry scheduled for: ${nextRetry.toLocaleString()}`);
      return false;
    }

  } catch (error: any) {
    console.error(`❌ Error sending initial confirmation for booking ${bookingId}:`, error.message);
    return false;
  }
}

/**
 * Check if confirmation was already sent for a booking
 */
export async function isConfirmationSent(bookingId: string): Promise<boolean> {
  try {
    const result = await db
      .select({ confirmationSent: bookings.confirmationSent })
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .limit(1);

    return result.length > 0 ? result[0].confirmationSent : false;
  } catch (error: any) {
    console.error(`❌ Error checking confirmation status for ${bookingId}:`, error.message);
    return false;
  }
}

/**
 * Get all failed confirmations
 */
export async function getFailedConfirmations() {
  try {
    const failed = await db
      .select({
        id: bookings.id,
        customerName: bookings.customerName,
        phoneNumber: bookings.phoneNumber,
        theatreName: bookings.theatreName,
        showDate: bookings.showDate,
        showStartTime: bookings.showStartTime,
        totalAmount: bookings.totalAmount,
        bookingDate: bookings.bookingDate,
        confirmationAttempts: bookings.confirmationAttempts,
        confirmationLastAttempt: bookings.confirmationLastAttempt,
        confirmationFailureReason: bookings.confirmationFailureReason,
        confirmationNextRetry: bookings.confirmationNextRetry,
        createdAt: bookings.createdAt
      })
      .from(bookings)
      .where(
        sql`${bookings.confirmationSent} = FALSE AND ${bookings.confirmationAttempts} > 0`
      )
      .orderBy(sql`${bookings.confirmationLastAttempt} DESC`);

    return failed;
  } catch (error: any) {
    console.error('❌ Error getting failed confirmations:', error.message);
    return [];
  }
}

/**
 * Get count of failed confirmations
 */
export async function getFailedConfirmationsCount(): Promise<number> {
  try {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(bookings)
      .where(
        sql`${bookings.confirmationSent} = FALSE AND ${bookings.confirmationAttempts} > 0`
      );

    return result[0]?.count || 0;
  } catch (error: any) {
    console.error('❌ Error getting failed confirmations count:', error.message);
    return 0;
  }
}

/**
 * Retry confirmation for a booking (manual retry)
 */
export async function retryConfirmation(bookingId: string): Promise<boolean> {
  try {
    console.log(`🔄 Manually retrying confirmation for booking ${bookingId}`);
    return await sendInitialConfirmation(bookingId);
  } catch (error: any) {
    console.error(`❌ Error retrying confirmation for ${bookingId}:`, error.message);
    return false;
  }
}

/**
 * Retry all failed confirmations (bulk retry)
 */
export async function retryAllFailedConfirmations(): Promise<{ success: number; failed: number }> {
  try {
    console.log('🔄 Retrying all failed confirmations...');

    const failed = await getFailedConfirmations();
    let successCount = 0;
    let failedCount = 0;

    for (const booking of failed) {
      const success = await sendInitialConfirmation(booking.id);
      if (success) {
        successCount++;
      } else {
        failedCount++;
      }

      // Small delay between retries to avoid overwhelming the server
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log(`✅ Retry complete: ${successCount} succeeded, ${failedCount} failed`);
    return { success: successCount, failed: failedCount };
  } catch (error: any) {
    console.error('❌ Error retrying all confirmations:', error.message);
    return { success: 0, failed: 0 };
  }
}

/**
 * Process scheduled retries (called by cron job)
 */
export async function processScheduledRetries(): Promise<void> {
  try {
    const now = new Date().toISOString();

    // Get bookings that are due for retry
    const dueForRetry = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(
        sql`${bookings.confirmationSent} = FALSE 
            AND ${bookings.confirmationNextRetry} IS NOT NULL 
            AND ${bookings.confirmationNextRetry} <= ${now}`
      );

    if (dueForRetry.length === 0) {
      return;
    }

    console.log(`🔄 Processing ${dueForRetry.length} scheduled retries...`);

    for (const booking of dueForRetry) {
      await sendInitialConfirmation(booking.id);
      // Small delay between retries
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  } catch (error: any) {
    console.error('❌ Error processing scheduled retries:', error.message);
  }
}
