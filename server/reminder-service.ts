/**
 * WhatsApp Reminder Service
 * 
 * Handles automated WhatsApp reminders for bookings:
 * - Day-before reminders (triggered daily at 12 PM)
 * - 1-hour before reminders (triggered every 5 minutes)
 * - 30-minute before reminders (triggered every 5 minutes)
 * 
 * Integrates with Google Cloud Scheduler and TurboDev webhook
 */

import { db } from './db';
import { bookings } from '../shared/schema';
import { eq, and, sql, isNotNull } from 'drizzle-orm';
import axios from 'axios';

interface BookingForReminder {
  id: string;
  customerName: string;
  phoneNumber: string | null;
  theatreName: string;
  showDate: string | null;
  showStartTime: string | null;
  showEndTime: string | null;
  guests: number;
  timeSlot: string;
  totalAmount: number;
  bookingDate: string;
}

interface ReminderResult {
  success: boolean;
  processed: number;
  failed: number;
  errors: string[];
}

/**
 * Get webhook URL for specific reminder type
 */
function getWebhookUrlForType(type: string): string | null {
  const fallbackUrl = process.env.TURBODEV_API_URL;

  switch (type) {
    case 'day_before_reminder':
      return process.env.DAY_BEFORE_WEBHOOK_URL || fallbackUrl || null;
    case 'hour_reminder':
      return process.env.ONE_HOUR_WEBHOOK_URL || fallbackUrl || null;
    case 'half_hour_reminder':
      return process.env.HALF_HOUR_WEBHOOK_URL || fallbackUrl || null;
    default:
      return fallbackUrl || null;
  }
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
 * Send WhatsApp message via TurboDev webhook
 */
async function sendReminderWebhook(
  booking: BookingForReminder,
  type: string,
  message: string
): Promise<boolean> {
  try {
    const webhookUrl = getWebhookUrlForType(type);

    if (!webhookUrl) {
      console.error(`❌ Configuration error: No webhook URL configured for reminder type ${type}`);
      return false;
    }

    // Format phone number with country code
    const formattedPhone = formatPhoneNumberWithCountryCode(booking.phoneNumber);

    // Check MODE to determine which phone number to use
    const mode = process.env.MODE || 'Prod';
    const testPhoneNumber = process.env.TEST_PHONE_NUMBER;

    let targetPhoneNumber = formattedPhone;
    if (mode === 'Test' && testPhoneNumber) {
      targetPhoneNumber = formatPhoneNumberWithCountryCode(testPhoneNumber);
      console.log(`🧪 TEST MODE: Redirecting ${type} from ${formattedPhone} to ${targetPhoneNumber}`);
    }

    // Parse time slot to get start and end times with AM/PM
    const parseTimeSlot = (timeSlot: string): { startTime: string; endTime: string } => {
      try {
        const [start, end] = timeSlot.split('-').map(t => t.trim());
        return {
          startTime: formatTimeForDisplay(start),
          endTime: formatTimeForDisplay(end)
        };
      } catch (error) {
        return { startTime: '', endTime: '' };
      }
    };

    const { startTime, endTime } = parseTimeSlot(booking.timeSlot || '');

    // Format booking date
    const formatDate = (dateString: string): string => {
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
    };

    const formattedDate = formatDate(booking.bookingDate);

    // Build comprehensive payload with all booking details
    const payload: any = {
      name: booking.customerName,
      venue: booking.theatreName,
      booking_date: formattedDate,
      start_time: startTime || (booking.showStartTime ? formatTimeForDisplay(booking.showStartTime) : ''),
      end_time: endTime || (booking.showEndTime ? formatTimeForDisplay(booking.showEndTime) : ''),
      guest_count: booking.guests?.toString() || '0',
      phone: formattedPhone, // Original customer phone (always included)
      location: booking.theatreName, // Using theatre name as location
      message: message // Include the generated message text
    };

    // In test mode, append test number to payload
    if (mode === 'Test' && testPhoneNumber) {
      payload.test_phone = targetPhoneNumber; // The test number where message will be sent
      payload.original_phone = formattedPhone; // Keep original for reference
    }

    console.log(`📤 Sending ${type} reminder for booking ${booking.id} to ${booking.customerName}`);
    console.log(`   Original Phone: ${booking.phoneNumber} → ${formattedPhone}`);
    console.log(`   Target Phone: ${targetPhoneNumber}`);
    console.log(`   Mode: ${mode}`);
    console.log(`   Payload:`, JSON.stringify(payload, null, 2));

    const response = await axios.post(webhookUrl, payload, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 10000
    });

    if (response.status >= 200 && response.status < 300) {
      // Validate response body if available
      if (response.data && typeof response.data === 'object') {
        if (response.data.success === false) {
          console.error(`❌ ${type} reminder failed: Webhook returned success=false`, response.data);
          return false;
        }
        // If success is true or undefined (but status is 200), consider it a success
        console.log(`✅ ${type} reminder sent successfully for booking ${booking.id}`);
        console.log(`   Response:`, JSON.stringify(response.data, null, 2));
        return true;
      }

      console.log(`✅ ${type} reminder sent successfully for booking ${booking.id}`);
      return true;
    } else {
      console.error(`❌ ${type} reminder failed with status ${response.status} for booking ${booking.id}`);
      return false;
    }
  } catch (error: any) {
    console.error(`❌ Error sending ${type} reminder for booking ${booking.id}:`, error.message);
    return false;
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
 * Get current time in Asia/Kolkata timezone
 * @returns Date object representing current time in IST
 */
function getNowInIST(): Date {
  // Get current time and convert to IST
  const now = new Date();
  const istString = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
  return new Date(istString);
}

/**
 * Calculate show_start_datetime from show_date and show_start_time
 * Properly handles Asia/Kolkata timezone
 * 
 * @param showDate - Date in YYYY-MM-DD format (already in IST)
 * @param showStartTime - Time in HH:MM format (already in IST)
 * @returns Date object representing the show time in IST
 */
function calculateShowStartDatetime(showDate: string, showStartTime: string): Date {
  try {
    // Parse the date and time components
    const [year, month, day] = showDate.split('-').map(Number);
    const [hours, minutes] = showStartTime.split(':').map(Number);

    // Create a date in local time, then convert to IST
    const localDate = new Date(year, month - 1, day, hours, minutes, 0);

    // Convert to IST string and parse back
    const istString = localDate.toLocaleString('en-US', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });

    return new Date(istString);
  } catch (error) {
    console.error('Error calculating show datetime:', error);
    // Fallback: simple date parsing
    const dateTimeString = `${showDate}T${showStartTime}:00`;
    return new Date(dateTimeString);
  }
}

/**
 * Run day-before reminders
 * Called by Cloud Scheduler daily at 12:00 PM Asia/Kolkata
 */
export async function runDayBeforeReminders(): Promise<ReminderResult> {
  console.log('🔄 Starting day-before reminders...');
  console.log('DEBUG ENV CHECK:', {
    DAY_BEFORE_WEBHOOK_URL: process.env.DAY_BEFORE_WEBHOOK_URL ? 'Set' : 'Missing',
    TURBODEV_API_URL: process.env.TURBODEV_API_URL ? 'Set' : 'Missing',
    MODE: process.env.MODE
  });

  const result: ReminderResult = {
    success: true,
    processed: 0,
    failed: 0,
    errors: []
  };

  try {

    // Calculate tomorrow's date in Asia/Kolkata timezone
    const now = getNowInIST();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Format as YYYY-MM-DD in IST
    const year = tomorrow.getFullYear();
    const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const day = String(tomorrow.getDate()).padStart(2, '0');
    const tomorrowDate = `${year}-${month}-${day}`;

    console.log(`📅 Looking for bookings on ${tomorrowDate} (Asia/Kolkata timezone)`);

    // DEBUG: Check if ANY bookings exist for this date, ignoring flags
    const allBookingsForDate = await db
      .select({ id: bookings.id, bookingDate: bookings.bookingDate, reminderSent: bookings.reminderDayBeforeSent, phone: bookings.phoneNumber })
      .from(bookings)
      .where(eq(bookings.bookingDate, tomorrowDate));

    console.log(`🔍 DEBUG: Total bookings found for ${tomorrowDate}: ${allBookingsForDate.length}`);
    if (allBookingsForDate.length > 0) {
      console.log('   Sample booking:', JSON.stringify(allBookingsForDate[0]));
    }

    // Find bookings for tomorrow that need day-before reminders
    const bookingsToRemind = await db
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
        bookingDate: bookings.bookingDate
      })
      .from(bookings)
      .where(
        and(
          eq(bookings.bookingDate, tomorrowDate),
          eq(bookings.reminderDayBeforeSent, false),
          isNotNull(bookings.phoneNumber),
          sql`${bookings.phoneNumber} != ''`
        )
      );

    console.log(`📋 Found ${bookingsToRemind.length} bookings for day-before reminders`);

    for (const booking of bookingsToRemind) {
      try {
        // Check if show is in the future
        const showDateTime = calculateShowStartDatetime(
          booking.showDate || booking.bookingDate,
          booking.showStartTime || '15:00'
        );

        if (showDateTime <= now) {
          console.log(`⏭️  Skipping booking ${booking.id}: show time has passed`);
          continue;
        }

        // Format time for display
        const timeFormatted = formatTimeForDisplay(booking.showStartTime || '15:00');

        const message = `Hi ${booking.customerName}, this is a reminder that your show at ${booking.theatreName} is booked for tomorrow at ${timeFormatted}. Please arrive 10 minutes early. - Rosae`;

        const sent = await sendReminderWebhook(booking, 'day_before_reminder', message);

        if (sent) {
          // Update the reminder flag
          await db
            .update(bookings)
            .set({ reminderDayBeforeSent: true })
            .where(eq(bookings.id, booking.id));

          result.processed++;
        } else {
          result.failed++;
          result.errors.push(`Failed to send day-before reminder for booking ${booking.id}`);
        }

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));

      } catch (error: any) {
        console.error(`❌ Error processing day-before reminder for booking ${booking.id}:`, error.message);
        result.failed++;
        result.errors.push(`Error processing booking ${booking.id}: ${error.message}`);
      }
    }

    console.log(`✅ Day-before reminders complete: ${result.processed} sent, ${result.failed} failed`);

  } catch (error: any) {
    console.error('❌ Error in runDayBeforeReminders:', error.message);
    result.success = false;
    result.errors.push(`System error: ${error.message}`);
  }

  return result;
}

/**
 * Run 1-hour before reminders
 * Called by Cloud Scheduler every 5 minutes
 */
export async function runOneHourReminders(): Promise<ReminderResult> {
  console.log('🔄 Starting 1-hour reminders...');

  const result: ReminderResult = {
    success: true,
    processed: 0,
    failed: 0,
    errors: []
  };

  try {
    // Get current time in Asia/Kolkata
    const now = getNowInIST();
    // Target window: 55-65 minutes from now
    const windowStart = new Date(now.getTime() + 55 * 60 * 1000);
    const windowEnd = new Date(now.getTime() + 65 * 60 * 1000);

    console.log(`⏰ Looking for bookings between ${windowStart.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })} and ${windowEnd.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })} IST`);

    // Find all bookings that haven't received 1-hour reminder
    const allBookings = await db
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
        bookingDate: bookings.bookingDate
      })
      .from(bookings)
      .where(
        and(
          eq(bookings.reminderOneHourSent, false),
          isNotNull(bookings.phoneNumber),
          sql`${bookings.phoneNumber} != ''`,
          isNotNull(bookings.showDate),
          isNotNull(bookings.showStartTime)
        )
      );

    // Filter bookings in the time window
    const bookingsToRemind = allBookings.filter(booking => {
      const showDateTime = calculateShowStartDatetime(
        booking.showDate!,
        booking.showStartTime!
      );
      return showDateTime >= windowStart && showDateTime <= windowEnd && showDateTime > now;
    });

    console.log(`📋 Found ${bookingsToRemind.length} bookings for 1-hour reminders`);

    for (const booking of bookingsToRemind) {
      try {
        const timeFormatted = formatTimeForDisplay(booking.showStartTime!);

        const message = `Reminder: Your show at ${booking.theatreName} starts in about 1 hour at ${timeFormatted}. See you soon! - Rosae`;

        const sent = await sendReminderWebhook(booking, 'hour_reminder', message);

        if (sent) {
          await db
            .update(bookings)
            .set({ reminderOneHourSent: true })
            .where(eq(bookings.id, booking.id));

          result.processed++;
        } else {
          result.failed++;
          result.errors.push(`Failed to send 1-hour reminder for booking ${booking.id}`);
        }

        await new Promise(resolve => setTimeout(resolve, 100));

      } catch (error: any) {
        console.error(`❌ Error processing 1-hour reminder for booking ${booking.id}:`, error.message);
        result.failed++;
        result.errors.push(`Error processing booking ${booking.id}: ${error.message}`);
      }
    }

    console.log(`✅ 1-hour reminders complete: ${result.processed} sent, ${result.failed} failed`);

  } catch (error: any) {
    console.error('❌ Error in runOneHourReminders:', error.message);
    result.success = false;
    result.errors.push(`System error: ${error.message}`);
  }

  return result;
}

/**
 * Run 30-minute before reminders
 * Called by Cloud Scheduler every 5 minutes
 */
export async function runHalfHourReminders(): Promise<ReminderResult> {
  console.log('🔄 Starting 30-minute reminders...');

  const result: ReminderResult = {
    success: true,
    processed: 0,
    failed: 0,
    errors: []
  };

  try {
    // Get current time in Asia/Kolkata
    const now = getNowInIST();
    // Target window: 25-35 minutes from now
    const windowStart = new Date(now.getTime() + 25 * 60 * 1000);
    const windowEnd = new Date(now.getTime() + 35 * 60 * 1000);

    console.log(`⏰ Looking for bookings between ${windowStart.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })} and ${windowEnd.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })} IST`);

    // Find all bookings that haven't received 30-minute reminder
    const allBookings = await db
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
        bookingDate: bookings.bookingDate
      })
      .from(bookings)
      .where(
        and(
          eq(bookings.reminderHalfHourSent, false),
          isNotNull(bookings.phoneNumber),
          sql`${bookings.phoneNumber} != ''`,
          isNotNull(bookings.showDate),
          isNotNull(bookings.showStartTime)
        )
      );

    // Filter bookings in the time window
    const bookingsToRemind = allBookings.filter(booking => {
      const showDateTime = calculateShowStartDatetime(
        booking.showDate!,
        booking.showStartTime!
      );
      return showDateTime >= windowStart && showDateTime <= windowEnd && showDateTime > now;
    });

    console.log(`📋 Found ${bookingsToRemind.length} bookings for 30-minute reminders`);

    for (const booking of bookingsToRemind) {
      try {
        const timeFormatted = formatTimeForDisplay(booking.showStartTime!);

        const message = `Reminder: Your show at ${booking.theatreName} starts in about 30 minutes at ${timeFormatted}. We're excited to host you! - Rosae`;

        const sent = await sendReminderWebhook(booking, 'half_hour_reminder', message);

        if (sent) {
          await db
            .update(bookings)
            .set({ reminderHalfHourSent: true })
            .where(eq(bookings.id, booking.id));

          result.processed++;
        } else {
          result.failed++;
          result.errors.push(`Failed to send 30-minute reminder for booking ${booking.id}`);
        }

        await new Promise(resolve => setTimeout(resolve, 100));

      } catch (error: any) {
        console.error(`❌ Error processing 30-minute reminder for booking ${booking.id}:`, error.message);
        result.failed++;
        result.errors.push(`Error processing booking ${booking.id}: ${error.message}`);
      }
    }

    console.log(`✅ 30-minute reminders complete: ${result.processed} sent, ${result.failed} failed`);

  } catch (error: any) {
    console.error('❌ Error in runHalfHourReminders:', error.message);
    result.success = false;
    result.errors.push(`System error: ${error.message}`);
  }

  return result;
}
