/**
 * Calendar Sync Utilities
 * 
 * Shared utilities for parsing calendar events and computing booking data.
 * Extracted from calendar-sync.ts for reuse in event processor.
 */

import { storage } from './storage';

/**
 * Parse event summary and description to extract booking information
 */
export async function parseEventToBooking(summary: string, description: string = ''): Promise<{
  theatreName: string;
  customerName: string;
  guests: number;
  phone?: string;
  cashAmount: number;
  upiAmount: number;
  totalAmount: number;
  pending: number;
} | null> {
  // Get valid theater names from configuration
  let validTheaterNames: string[] = [];
  try {
    const config = await storage.getConfig();
    validTheaterNames = config.theatres || [];
  } catch (error) {
    console.error('Error fetching theater configuration:', error);
  }

  const fullText = (summary + '\n' + description).trim();

  try {
    const lines = fullText.split('\n').map(line => line.trim()).filter(line => line);

    if (lines.length === 0) return null;

    // Theatre name from first token of first line
    let theatreName = lines[0].split(/\s+/)[0] || 'Screen-1';

    // Validate theater name
    if (validTheaterNames && validTheaterNames.length > 0) {
      const normalizedTheaterName = theatreName.toLowerCase().trim();
      const matchedTheater = validTheaterNames.find(t =>
        t.toLowerCase().trim() === normalizedTheaterName
      );

      if (!matchedTheater) {
        console.log(`⚠️ Skipping event - theater name "${theatreName}" not found in valid theaters`);
        return null;
      }

      theatreName = matchedTheater;
    }

    let customerName = 'Walk-in';
    let guests = 2;
    let phone: string | undefined;
    let cashAmount = 0;
    let upiAmount = 0;
    let pending = 0;

    // Parse through lines
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Guest count
      const guestMatch = line.match(/(\d+)\s*guests?/i);
      if (guestMatch) {
        guests = parseInt(guestMatch[1], 10);
      }

      // Phone number
      let phoneMatch = line.match(/(?:^|\W)([\d\s\-\+\(\)]{7,20})(?:$|\W)/);
      if (!phoneMatch) {
        phoneMatch = line.match(/(\d{7,15})/);
      }

      if (phoneMatch) {
        let rawPhone = phoneMatch[1];
        let cleanedPhone = rawPhone.replace(/[^0-9+]/g, '');

        if (cleanedPhone.startsWith('+91')) {
          cleanedPhone = cleanedPhone.substring(3);
        } else if (cleanedPhone.startsWith('91') && cleanedPhone.length >= 12) {
          cleanedPhone = cleanedPhone.substring(2);
        }

        cleanedPhone = cleanedPhone.replace(/^0+/, '');

        if (cleanedPhone.length >= 10) {
          cleanedPhone = cleanedPhone.slice(-10);
        }

        if (cleanedPhone.length === 10 && /^\d{10}$/.test(cleanedPhone)) {
          phone = cleanedPhone;
        }
      }

      // Customer name
      if (line.toLowerCase().includes('booking:')) {
        const bookingMatch = line.match(/booking:\s*(.+?)(?:\s+paid\s*[::]|$)/i);
        if (bookingMatch) {
          customerName = bookingMatch[1].trim();
        }
      }

      // Inline payment format
      const inlinePaymentMatch = line.match(/^(.+?)\s+paid\s*[:\s]\s*(\d+(?:\.\d+)?)\s*(?:cash)?(?:[,\s]*pending\s*[:\s]\s*(\d+(?:\.\d+)?))?/i);
      if (inlinePaymentMatch) {
        const [, name, paidAmount, pendingAmount] = inlinePaymentMatch;
        if (name && name.trim().length > 1 && customerName === 'Walk-in') {
          customerName = name.trim();
        }
        const paid = parseFloat(paidAmount);
        if (line.toLowerCase().includes('cash')) {
          cashAmount = paid;
        } else {
          upiAmount = paid;
        }
        if (pendingAmount) {
          pending = parseFloat(pendingAmount);
        }
      } else {
        // Separate line parsing
        const cashMatch = line.match(/paid:\s*(\d+(?:\.\d+)?)\s*cash/i);
        if (cashMatch) {
          cashAmount = parseFloat(cashMatch[1]);
        }

        const upiMatch = line.match(/paid:\s*(\d+(?:\.\d+)?)(?!\s*cash)/i);
        if (upiMatch && !cashMatch) {
          upiAmount = parseFloat(upiMatch[1]);
        }

        const pendingMatch = line.match(/pending\s*:\s*(\d+(?:\.\d+)?)/i);
        if (pendingMatch) {
          pending = parseFloat(pendingMatch[1]);
        }
      }
    }

    const totalAmount = cashAmount + upiAmount + pending;

    if (theatreName && customerName) {
      return {
        theatreName,
        customerName,
        guests: guests > 0 ? guests : 2,
        phone,
        cashAmount,
        upiAmount,
        totalAmount,
        pending
      };
    }

    return null;

  } catch (error) {
    console.error('Error parsing event to booking:', error);
    return null;
  }
}

/**
 * Compute booking date and time slot from event start/end times
 */
export function computeBookingDateTime(startTime: string, endTime: string): {
  bookingDate: string;
  timeSlot: string;
} {
  const startIso = String(startTime);
  const endIso = String(endTime);
  const bookingDate = startIso.slice(0, 10); // YYYY-MM-DD
  const startTimeStr = startIso.slice(11, 16); // HH:MM
  const endTimeStr = endIso.slice(11, 16); // HH:MM
  const timeSlot = `${startTimeStr}-${endTimeStr}`;
  return { bookingDate, timeSlot };
}
