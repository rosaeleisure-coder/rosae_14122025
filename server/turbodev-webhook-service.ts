/**
 * TurboDev Webhook Service
 * 
 * Sends booking data to TurboDev webhook for external integrations.
 * This service is called whenever a booking is created or updated.
 */

import axios from 'axios';

/**
 * Format phone number with country code (91 for India)
 * Adds 91 prefix if not already present
 */
function formatPhoneNumberWithCountryCode(phoneNumber: string | null): string | null {
  if (!phoneNumber) return null;

  // Remove any spaces, dashes, or special characters
  const cleaned = phoneNumber.replace(/[\s\-\(\)]/g, '');

  // If already starts with 91, return as is
  if (cleaned.startsWith('91')) {
    return cleaned;
  }

  // If starts with +91, remove + and return
  if (cleaned.startsWith('+91')) {
    return cleaned.substring(1);
  }

  // If starts with 0, remove it and add 91
  if (cleaned.startsWith('0')) {
    return '91' + cleaned.substring(1);
  }

  // Otherwise, add 91 prefix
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

interface BookingData {
  id: string;
  theatreName: string;
  timeSlot: string;
  guests: number;
  customerName: string;
  phoneNumber: string | null;
  age: number | null;
  totalAmount: number;
  cashAmount: number;
  upiAmount: number;
  snacksAmount: number;
  snacksCash: number;
  snacksUpi: number;
  bookingDate: string;
  isEighteenPlus: boolean;
  eighteenPlusReason: string | null;
  eighteenPlusDescription: string | null;
  visited: boolean;
  visitedReason: string | null;
  visitedDescription: string | null;
  repeatCount: number;
  createdBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  refundStatus: string | null;
  refundAmount: number;
  refundReason: string | null;
  refundedAt: string | null;
  refundRequestedBy: string | null;
  refundApprovedBy: string | null;
  reviewFlag: boolean;
  cdlLinkId: string | null;
  cdlCompleted: boolean;
  cdlSubmissionId: string | null;
  isLocked: boolean;
  googleEventId: string | null;
}

interface TurboDevWebhookResponse {
  success: boolean;
  message?: string;
  error?: string;
}

/**
 * Send booking data to TurboDev webhook
 */
export async function sendBookingToTurboDev(
  booking: BookingData,
  action: 'created' | 'updated' = 'created'
): Promise<{ success: boolean; error?: string }> {
  try {
    const turboDevUrl = process.env.TURBODEV_API_URL;
    const turboDevToken = process.env.TURBODEV_API_TOKEN;

    // Check if TurboDev webhook is configured
    if (!turboDevUrl) {
      console.log('TurboDev webhook URL not configured (TURBODEV_API_URL is empty), skipping');
      return { success: false, error: 'Not configured' };
    }

    console.log(`DEBUG: Using TurboDev URL: ${turboDevUrl}`);

    // Format phone number with country code
    const formattedPhoneNumber = formatPhoneNumberWithCountryCode(booking.phoneNumber);

    // Check MODE to determine which phone number to use
    const mode = process.env.MODE || 'Prod';
    const testPhoneNumber = process.env.TEST_PHONE_NUMBER;

    let targetPhoneNumber = formattedPhoneNumber;
    if (mode === 'Test' && testPhoneNumber) {
      targetPhoneNumber = formatPhoneNumberWithCountryCode(testPhoneNumber);
      console.log(`🧪 TEST MODE: Redirecting message from ${formattedPhoneNumber} to ${targetPhoneNumber}`);
    }

    console.log(`📤 Sending booking to TurboDev webhook: ${action} - ${booking.customerName}`);
    console.log(`   Booking ID: ${booking.id}`);
    console.log(`   Original Phone: ${booking.phoneNumber} → ${formattedPhoneNumber}`);
    console.log(`   Target Phone: ${targetPhoneNumber}`);
    console.log(`   Mode: ${mode}`);
    console.log(`   Fields: ${Object.keys(booking).length} total fields`);

    // Parse time slot to get start and end times with AM/PM
    const { startTime, endTime } = parseTimeSlot(booking.timeSlot || '');

    // Format booking date for display
    const formattedDate = formatDateForDisplay(booking.bookingDate);

    // Build comprehensive payload with all booking details
    const payload: any = {
      name: booking.customerName,
      venue: booking.theatreName,
      booking_date: formattedDate,
      start_time: startTime,
      end_time: endTime,
      guest_count: booking.guests?.toString() || '0',
      phone: formattedPhoneNumber, // Original customer phone (always included)
      location: booking.theatreName, // Using theatre name as location
    };

    // In test mode, append test number to payload
    if (mode === 'Test' && testPhoneNumber) {
      payload.test_phone = targetPhoneNumber; // The test number where message will be sent
      payload.original_phone = formattedPhoneNumber; // Keep original for reference
    }

    console.log(`   Payload:`, JSON.stringify(payload, null, 2));

    // Prepare headers
    const headers: any = {
      'Content-Type': 'application/json',
      'book': action === 'created' ? 'new' : 'updated', // Indicate booking status
    };

    // Add authorization header if token is provided and not "none"
    if (turboDevToken && turboDevToken !== 'none') {
      headers['Authorization'] = `Bearer ${turboDevToken}`;
    }

    // Send to TurboDev webhook
    const response = await axios.post(turboDevUrl, payload, {
      headers,
      timeout: 10000, // 10 second timeout
    });

    // Check response
    if (response.status === 200 || response.status === 201 || response.status === 204) {
      console.log(`✅ Booking sent to TurboDev successfully: ${booking.id}`);
      return { success: true };
    } else {
      console.warn(`⚠️  TurboDev webhook returned status ${response.status}`);
      return {
        success: false,
        error: `Unexpected status: ${response.status}`,
      };
    }
  } catch (error: any) {
    console.error('❌ Error sending booking to TurboDev:', error.message);

    if (error.response) {
      console.error('TurboDev response error:', {
        status: error.response.status,
        data: error.response.data,
      });
      return {
        success: false,
        error: `HTTP ${error.response.status}: ${JSON.stringify(error.response.data)}`,
      };
    } else if (error.request) {
      return {
        success: false,
        error: 'No response from TurboDev webhook',
      };
    } else {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

/**
 * Send multiple bookings to TurboDev webhook (for bulk operations)
 */
export async function sendBulkBookingsToTurboDev(
  bookings: BookingData[]
): Promise<{ success: boolean; sent: number; failed: number }> {
  console.log(`📤 Sending ${bookings.length} bookings to TurboDev webhook...`);

  let sent = 0;
  let failed = 0;

  for (const booking of bookings) {
    const result = await sendBookingToTurboDev(booking, 'created');
    if (result.success) {
      sent++;
    } else {
      failed++;
    }

    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  console.log(`✅ Bulk send complete: ${sent} sent, ${failed} failed`);

  return {
    success: failed === 0,
    sent,
    failed,
  };
}

/**
 * Check if TurboDev webhook is configured and reachable
 */
export async function testTurboDevWebhook(): Promise<{
  configured: boolean;
  reachable: boolean;
  error?: string;
}> {
  const turboDevUrl = process.env.TURBODEV_API_URL;

  if (!turboDevUrl) {
    return {
      configured: false,
      reachable: false,
      error: 'TURBODEV_API_URL not configured',
    };
  }

  try {
    // Send a test ping
    const response = await axios.post(
      turboDevUrl,
      {
        event: 'test.ping',
        timestamp: new Date().toISOString(),
        data: { message: 'Test connection from Rosae booking system' },
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 5000,
      }
    );

    return {
      configured: true,
      reachable: response.status >= 200 && response.status < 300,
    };
  } catch (error: any) {
    return {
      configured: true,
      reachable: false,
      error: error.message,
    };
  }
}

/**
 * Send cancellation notification to TurboDev webhook
 */
export async function sendCancellationToTurboDev(
  booking: BookingData
): Promise<{ success: boolean; error?: string }> {
  try {
    // Use specific cancellation webhook URL, fallback to main TurboDev URL
    const turboDevUrl = process.env.CANCELLATION_WEBHOOK_URL ||
      process.env.TURBODEV_API_URL;
    const turboDevToken = process.env.TURBODEV_API_TOKEN;

    // Check if TurboDev webhook is configured
    if (!turboDevUrl) {
      console.log('Cancellation webhook URL not configured (CANCELLATION_WEBHOOK_URL and TURBODEV_API_URL are empty), skipping cancellation');
      return { success: false, error: 'Not configured' };
    }

    console.log(`DEBUG: Using TurboDev URL for cancellation: ${turboDevUrl}`);

    // Format phone number with country code
    const formattedPhoneNumber = formatPhoneNumberWithCountryCode(booking.phoneNumber);

    // Check MODE to determine which phone number to use
    const mode = process.env.MODE || 'Prod';
    const testPhoneNumber = process.env.TEST_PHONE_NUMBER;

    let targetPhoneNumber = formattedPhoneNumber;
    if (mode === 'Test' && testPhoneNumber) {
      targetPhoneNumber = formatPhoneNumberWithCountryCode(testPhoneNumber);
      console.log(`🧪 TEST MODE: Redirecting cancellation from ${formattedPhoneNumber} to ${targetPhoneNumber}`);
    }

    console.log(`📤 Sending cancellation to TurboDev webhook: ${booking.customerName}`);
    console.log(`   Booking ID: ${booking.id}`);
    console.log(`   Original Phone: ${booking.phoneNumber} → ${formattedPhoneNumber}`);
    console.log(`   Target Phone: ${targetPhoneNumber}`);
    console.log(`   Mode: ${mode}`);

    // Parse time slot to get start and end times with AM/PM
    const { startTime, endTime } = parseTimeSlot(booking.timeSlot || '');

    // Format booking date for display
    const formattedDate = formatDateForDisplay(booking.bookingDate);

    // Build comprehensive payload with all booking details
    const payload: any = {
      name: booking.customerName,
      venue: booking.theatreName,
      booking_date: formattedDate,
      start_time: startTime,
      end_time: endTime,
      guest_count: booking.guests?.toString() || '0',
      phone: formattedPhoneNumber, // Original customer phone (always included)
      location: booking.theatreName, // Using theatre name as location
    };

    // In test mode, append test number to payload
    if (mode === 'Test' && testPhoneNumber) {
      payload.test_phone = targetPhoneNumber; // The test number where message will be sent
      payload.original_phone = formattedPhoneNumber; // Keep original for reference
    }

    console.log(`   Payload:`, JSON.stringify(payload, null, 2));

    // Prepare headers with cancellation indicator
    const headers: any = {
      'Content-Type': 'application/json',
      'book': 'cancelled', // Indicate this is a cancellation
    };

    // Add authorization header if token is provided and not \"none\"
    if (turboDevToken && turboDevToken !== 'none') {
      headers['Authorization'] = `Bearer ${turboDevToken}`;
    }

    // Send to TurboDev webhook
    const response = await axios.post(turboDevUrl, payload, {
      headers,
      timeout: 10000, // 10 second timeout
    });

    // Check response
    if (response.status === 200 || response.status === 201 || response.status === 204) {
      console.log(`✅ Cancellation sent to TurboDev successfully: ${booking.id}`);
      return { success: true };
    } else {
      console.warn(`⚠️  TurboDev webhook returned status ${response.status}`);
      return {
        success: false,
        error: `Unexpected status: ${response.status}`,
      };
    }
  } catch (error: any) {
    console.error('❌ Error sending cancellation to TurboDev:', error.message);
    return {
      success: false,
      error: error.message || 'Unknown error',
    };
  }
}
