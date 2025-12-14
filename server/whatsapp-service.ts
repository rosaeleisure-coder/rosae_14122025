/**
 * WhatsApp Service
 * 
 * Sends automated WhatsApp messages via TurboDev API for booking confirmations.
 */

import axios from 'axios';

/**
 * Send booking confirmation message via WhatsApp
 */
export async function sendBookingConfirmation(booking: any): Promise<{
  success: boolean;
  messageId?: string;
  error?: string;
}> {
  try {
    // Check if WhatsApp is enabled
    const whatsappEnabled = process.env.WHATSAPP_ENABLED !== 'false';
    if (!whatsappEnabled) {
      console.log('WhatsApp notifications disabled');
      return { success: false, error: 'WhatsApp disabled' };
    }

    // Validate phone number
    if (!booking.phoneNumber) {
      console.log('No phone number for booking, skipping WhatsApp');
      return { success: false, error: 'No phone number' };
    }

    // Format phone number
    const formattedPhone = formatPhoneNumber(booking.phoneNumber);
    if (!formattedPhone) {
      console.log('Invalid phone number format:', booking.phoneNumber);
      return { success: false, error: 'Invalid phone number' };
    }

    // Construct message
    const message = constructMessage(booking);

    // Send via TurboDev API
    const result = await sendWhatsAppMessage(formattedPhone, message);

    if (result.success) {
      console.log(`✅ WhatsApp sent to ${formattedPhone}: ${result.messageId}`);
    } else {
      console.log(`❌ WhatsApp failed to ${formattedPhone}: ${result.error}`);
    }

    return result;

  } catch (error: any) {
    console.error('Error sending WhatsApp confirmation:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Format phone number with country code
 */
export function formatPhoneNumber(phone: string): string | null {
  try {
    // Remove all non-digit characters
    let cleaned = phone.replace(/\D/g, '');

    // Remove leading zeros
    cleaned = cleaned.replace(/^0+/, '');

    // If exactly 10 digits, add +91
    if (cleaned.length === 10 && /^\d{10}$/.test(cleaned)) {
      return `+91${cleaned}`;
    }

    // If starts with 91 and has 12 digits total
    if (cleaned.startsWith('91') && cleaned.length === 12) {
      return `+${cleaned}`;
    }

    // If already has + prefix
    if (phone.startsWith('+')) {
      return phone;
    }

    console.warn('Could not format phone number:', phone);
    return null;

  } catch (error) {
    console.error('Error formatting phone number:', error);
    return null;
  }
}

/**
 * Construct WhatsApp message from booking data
 */
export function constructMessage(booking: any): string {
  try {
    // Format date
    const bookingDate = new Date(booking.bookingDate + 'T00:00:00');
    const formattedDate = bookingDate.toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    // Extract time from timeSlot (format: "HH:MM-HH:MM")
    const [startTime] = booking.timeSlot.split('-');

    // Construct message
    const message = `🎭 *Welcome to ROSAE Theatre!*

Hi ${booking.customerName},

Your booking has been confirmed! 🎉

📅 *Date:* ${formattedDate}
⏰ *Time:* ${startTime}
🏢 *Theatre:* ${booking.theatreName}
👥 *Guests:* ${booking.guests}
${booking.totalAmount > 0 ? `💰 *Amount:* ₹${booking.totalAmount}` : ''}

*Important Instructions:*
• Please arrive 15 minutes before show time
• Bring a valid ID proof
• Parking available on premises

For any queries, feel free to contact us.

*Enjoy your cinematic experience!* 🎬✨`;

    return message;

  } catch (error) {
    console.error('Error constructing message:', error);
    
    // Fallback simple message
    return `Your booking at ROSAE Theatre is confirmed for ${booking.bookingDate} at ${booking.timeSlot}. Theatre: ${booking.theatreName}. Thank you!`;
  }
}

/**
 * Send WhatsApp message via TurboDev API
 */
async function sendWhatsAppMessage(
  phoneNumber: string,
  message: string
): Promise<{
  success: boolean;
  messageId?: string;
  error?: string;
}> {
  try {
    const turboDevUrl = process.env.TURBODEV_API_URL;
    const turboDevToken = process.env.TURBODEV_API_TOKEN;

    if (!turboDevUrl || !turboDevToken) {
      console.error('TurboDev API credentials not configured');
      return {
        success: false,
        error: 'TurboDev API not configured',
      };
    }

    // Make API request to TurboDev webhook
    // TurboDev webhook format - adjust fields as needed
    const headers: any = {
      'Content-Type': 'application/json',
    };
    
    // Only add Authorization header if token is provided and not "none"
    if (turboDevToken && turboDevToken !== 'none') {
      headers['Authorization'] = `Bearer ${turboDevToken}`;
    }
    
    const response = await axios.post(
      turboDevUrl,
      {
        phone: phoneNumber,      // TurboDev typically uses 'phone' instead of 'to'
        message: message,        // Message content
        type: 'text',           // Message type
      },
      {
        headers,
        timeout: 10000, // 10 second timeout
      }
    );

    // Check response - TurboDev webhooks typically return 200 on success
    if (response.status === 200 || response.status === 201) {
      return {
        success: true,
        messageId: response.data?.messageId || response.data?.id || 'sent',
      };
    } else {
      return {
        success: false,
        error: response.data?.error || response.data?.message || 'Unknown error',
      };
    }

  } catch (error: any) {
    console.error('TurboDev API error:', error);

    if (error.response) {
      return {
        success: false,
        error: `API error: ${error.response.status} - ${error.response.data?.message || error.message}`,
      };
    } else if (error.request) {
      return {
        success: false,
        error: 'No response from TurboDev API',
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
 * Test WhatsApp service (for development/testing)
 */
export async function testWhatsAppService(phoneNumber: string, bookingId?: string): Promise<{
  success: boolean;
  message?: string;
  error?: string;
}> {
  try {
    let booking;

    if (bookingId) {
      booking = await import('./storage').then(m => m.storage.getBookingById(bookingId));
      if (!booking) {
        return { success: false, error: 'Booking not found' };
      }
    } else {
      // Create test booking
      booking = {
        customerName: 'Test Customer',
        phoneNumber: phoneNumber,
        bookingDate: new Date().toISOString().split('T')[0],
        timeSlot: '18:00-20:00',
        theatreName: 'Screen-1',
        guests: 2,
        totalAmount: 1000,
      };
    }

    const result = await sendBookingConfirmation(booking);

    return {
      success: result.success,
      message: result.success ? `Message sent: ${result.messageId}` : undefined,
      error: result.error,
    };

  } catch (error: any) {
    return {
      success: false,
      error: error.message,
    };
  }
}
