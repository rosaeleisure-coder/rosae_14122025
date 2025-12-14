import { getCalendarClient } from './google';
import { storage } from './storage';
import { format, parseISO } from 'date-fns';

interface SyncOptions {
  calendarId?: string;
  timeMin?: string;
  timeMax?: string;
}

interface ParsedBookingData {
  theatreName: string;
  customerName: string;
  guests: number;
  phone?: string;
  hasInvalidPhone?: boolean;
  cashAmount: number;
  upiAmount: number;
  totalAmount: number;
  pending: number;
}

/**
 * Parse event summary and description to extract booking information
 * Supports both detailed multiline format and simple fallback format
 */
function parseEventToBooking(summary: string, description: string = '', validTheaterNames: string[] = []): ParsedBookingData | null {
  const fullText = (summary + '\n' + description).trim();


  try {
    // Try detailed multiline format first
    const lines = fullText.split('\n').map(line => line.trim()).filter(line => line);


    if (lines.length > 0) {
      // Theatre name from first token of first line
      let theatreName = lines[0].split(/\s+/)[0] || 'Screen-1';

      // Validate theater name against existing configuration (only if theaters are configured)
      // If no theaters are configured, allow any theater name to be more flexible
      if (validTheaterNames && validTheaterNames.length > 0) {
        const normalizedTheaterName = theatreName.toLowerCase().trim();
        const matchedTheater = validTheaterNames.find(t =>
          t.toLowerCase().trim() === normalizedTheaterName
        );

        if (!matchedTheater) {
          console.log(`⚠️ Skipping event - theater name "${theatreName}" not found in valid theaters: ${validTheaterNames.join(', ')}`);
          console.log(`   Event summary: "${summary}"`);
          console.log(`   Note: If this is a valid theater, add it to configuration. Otherwise, the event will be skipped.`);
          return null;
        }

        // Use the exact case from configuration
        theatreName = matchedTheater;
      } else {
        // No theater validation configured - allow any theater name
        console.log(`ℹ️ No theater validation configured - accepting theater name: "${theatreName}"`);
      }

      let customerName = 'Walk-in';
      let guests = 2;
      let phone: string | undefined;
      let hasInvalidPhone = false;
      let cashAmount = 0;
      let upiAmount = 0;
      let pending = 0;

      // Parse through lines looking for patterns
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // Look for guest count: "N guests"
        const guestMatch = line.match(/(\d+)\s*guests?/i);
        if (guestMatch) {
          guests = parseInt(guestMatch[1], 10);
        }

        // Look for phone number with comprehensive pattern matching
        let phoneMatch = line.match(/(?:^|\W)([\d\s\-\+\(\)]{7,20})(?:$|\W)/);

        // Fallback: look for any sequence of 7+ digits that could be a phone number
        if (!phoneMatch) {
          phoneMatch = line.match(/(\d{7,15})/);
        }

        if (phoneMatch) {
          let rawPhone = phoneMatch[1];

          // Comprehensive phone number normalization - apply ALL checks sequentially
          let cleanedPhone = rawPhone
            // Step 1: Remove all non-digit characters except +
            .replace(/[^0-9+]/g, '');

          // Step 2: Handle +91 prefix
          if (cleanedPhone.startsWith('+91')) {
            cleanedPhone = cleanedPhone.substring(3);
          } else if (cleanedPhone.startsWith('91') && cleanedPhone.length >= 12) {
            cleanedPhone = cleanedPhone.substring(2);
          }

          // Step 3: Remove leading zeros
          cleanedPhone = cleanedPhone.replace(/^0+/, '');

          // Step 4: Ensure we have exactly 10 digits
          if (cleanedPhone.length >= 10) {
            cleanedPhone = cleanedPhone.slice(-10);
          }

          // Step 5: Validate the final result
          if (cleanedPhone.length === 10 && /^\d{10}$/.test(cleanedPhone)) {
            phone = cleanedPhone;
            console.log(`Phone number parsed successfully: ${rawPhone} -> ${phone}`);
          } else {
            console.log(`Invalid phone number after parsing: ${rawPhone} -> ${cleanedPhone}`);
            if (cleanedPhone.length < 10) {
              console.log(`❌ that particular booking has uneven phone number please check that`);
            }
            phone = undefined; // Invalid phone number
            hasInvalidPhone = true; // Mark that an invalid phone was found
          }
        }

        // Look for customer name after "Booking:" with better handling of Paid: suffix
        if (line.toLowerCase().includes('booking:')) {
          const bookingMatch = line.match(/booking:\s*(.+?)(?:\s+paid\s*[::]|$)/i);
          if (bookingMatch) {
            customerName = bookingMatch[1].trim();
          }
        }

        // Enhanced parsing for inline format like "Bhavana Paid :750.00,pending:429" or "COSMOS Booking: Akhil Paid: 750.00, pending : 1019"
        // First try to extract customer name from "Booking: Name Paid:" format
        const bookingPaidMatch = line.match(/booking:\s*(.+?)\s+paid:/i);
        if (bookingPaidMatch) {
          customerName = bookingPaidMatch[1].trim();
        }

        // Look for pattern: Name + Paid/paid + amount + optional pending (for simpler formats)
        const inlinePaymentMatch = line.match(/^(.+?)\s+paid\s*[:\s]\s*(\d+(?:\.\d+)?)\s*(?:cash)?(?:[,\s]*pending\s*[:\s]\s*(\d+(?:\.\d+)?))?/i);
        if (inlinePaymentMatch) {
          const [, name, paidAmount, pendingAmount] = inlinePaymentMatch;
          // Only use the name from inline match if we haven't already found one from booking format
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
          // Original separate line parsing for backward compatibility

          // Look for payments: "Paid: X cash", "Paid: X", "pending: Y"
          const cashMatch = line.match(/paid:\s*(\d+(?:\.\d+)?)\s*cash/i);
          if (cashMatch) {
            cashAmount = parseFloat(cashMatch[1]);
          }

          const upiMatch = line.match(/paid:\s*(\d+(?:\.\d+)?)(?!\s*cash)/i);
          if (upiMatch && !cashMatch) { // Only if not already matched as cash
            upiAmount = parseFloat(upiMatch[1]);
          }

          const pendingMatch = line.match(/pending\s*:\s*(\d+(?:\.\d+)?)/i);
          if (pendingMatch) {
            pending = parseFloat(pendingMatch[1]);
          }
        }

        // If we found "Paid" but no explicit customer name, look for name in nearby lines
        if (line.toLowerCase().includes('paid') && customerName === 'Walk-in') {
          // Look for customer name in previous lines
          for (let j = Math.max(0, i - 2); j < i; j++) {
            const prevLine = lines[j];
            if (!prevLine.toLowerCase().includes('booking:') &&
              !prevLine.match(/\d+\s*guests?/i) &&
              !prevLine.match(/\d{10}/) &&
              prevLine.length > 2) {
              customerName = prevLine.trim();
              break;
            }
          }
        }
      }


      const totalAmount = cashAmount + upiAmount + pending;

      // More lenient validation: accept booking if we have at least a theater name and customer name
      // This allows bookings with 0 amount (influencer bookings) and minimal data
      if (theatreName && customerName) {
        const result = {
          theatreName,
          customerName,
          guests: guests > 0 ? guests : 2, // Default to 2 guests if not specified
          phone,
          hasInvalidPhone,
          cashAmount,
          upiAmount,
          totalAmount,
          pending
        };
        console.log('✅ Parsed booking data:', {
          theatreName: result.theatreName,
          customerName: result.customerName,
          guests: result.guests,
          phone: result.phone || 'none',
          totalAmount: result.totalAmount
        });
        return result;
      }

      console.log(`⚠️ Insufficient data to create booking - missing theater name or customer name`);
    }

    // Fallback to simple format: "Theatre - X guests - Name (Phone)"
    const fallbackMatch = summary.match(/^(.+?)\s*-\s*(\d+)\s*guests?\s*-\s*(.+?)(?:\s*\(([\d\s\-\+]+)\))?$/i);
    if (fallbackMatch) {
      const [, theatre, guestCount, name, phoneStr] = fallbackMatch;
      let phone = undefined;
      let hasInvalidPhone = false;
      if (phoneStr) {
        // Comprehensive phone number normalization for fallback parsing
        let cleanedPhone = phoneStr
          // Step 1: Remove all non-digit characters except +
          .replace(/[^0-9+]/g, '');

        // Step 2: Handle +91 prefix
        if (cleanedPhone.startsWith('+91')) {
          cleanedPhone = cleanedPhone.substring(3);
        } else if (cleanedPhone.startsWith('91') && cleanedPhone.length >= 12) {
          cleanedPhone = cleanedPhone.substring(2);
        }

        // Step 3: Remove leading zeros
        cleanedPhone = cleanedPhone.replace(/^0+/, '');

        // Step 4: Ensure we have exactly 10 digits
        if (cleanedPhone.length >= 10) {
          cleanedPhone = cleanedPhone.slice(-10);
        }

        // Step 5: Validate the final result
        if (cleanedPhone.length === 10 && /^\d{10}$/.test(cleanedPhone)) {
          phone = cleanedPhone;
          console.log(`Fallback phone number parsed successfully: ${phoneStr} -> ${phone}`);
        } else {
          console.log(`Invalid fallback phone number: ${phoneStr} -> ${cleanedPhone}`);
          if (cleanedPhone.length < 10) {
            console.log(`❌ that particular booking has uneven phone number please check that`);
          }
          phone = undefined; // Invalid phone number
          hasInvalidPhone = true; // Mark that an invalid phone was found
        }
      }

      return {
        theatreName: theatre.trim(),
        customerName: name.trim(),
        guests: parseInt(guestCount, 10),
        phone: phone && phone.length === 10 ? phone : undefined,
        hasInvalidPhone,
        cashAmount: 0,
        upiAmount: 0,
        totalAmount: 0,
        pending: 0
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
 * Avoid any Date/toISOString timezone conversions. Slice from original ISO strings.
 */
function computeBookingDateTime(startTime: string, endTime: string): { bookingDate: string; timeSlot: string } {
  // Expect ISO like 2025-09-06T10:30:00+05:30 or ...Z
  const startIso = String(startTime);
  const endIso = String(endTime);
  const bookingDate = startIso.slice(0, 10); // YYYY-MM-DD
  const startTimeStr = startIso.slice(11, 16); // HH:MM
  const endTimeStr = endIso.slice(11, 16);   // HH:MM
  const timeSlot = `${startTimeStr}-${endTimeStr}`;
  return { bookingDate, timeSlot };
}

/**
 * Check if sync is enabled in integration settings
 */
async function isSyncEnabled(): Promise<boolean> {
  try {
    const config = await storage.getConfig();
    return config.integrationSettings?.calendarSyncEnabled !== false;
  } catch (error) {
    console.error('Error checking sync settings:', error);
    return true; // Default to enabled if we can't read settings
  }
}

/**
 * Get sync window from config or use default
 */
async function getSyncWindowDays(): Promise<number> {
  try {
    const config = await storage.getConfig();
    return config.integrationSettings?.syncWindowDays || 30;
  } catch (error) {
    console.error('Error getting sync window:', error);
    return 30; // Default to 30 days
  }
}

/**
 * Test parsing function with various formats for validation
 */
export function testEventParsing() {
  const testCases = [
    // Detailed multiline format
    {
      summary: 'Screen-1 - 4 guests',
      description: 'Booking: John Doe\nPaid: 500 cash\nPaid: 200\npending: 100\n9876543210',
      expected: {
        theatreName: 'Screen-1',
        customerName: 'John Doe',
        guests: 4,
        phone: '9876543210',
        cashAmount: 500,
        upiAmount: 200,
        totalAmount: 800,
        pending: 100
      }
    },
    // Simple fallback format
    {
      summary: 'Theatre-2 - 6 guests - Jane Smith (98765-43210)',
      description: '',
      expected: {
        theatreName: 'Theatre-2',
        customerName: 'Jane Smith',
        guests: 6,
        phone: '9876543210',
        cashAmount: 0,
        upiAmount: 0,
        totalAmount: 0,
        pending: 0
      }
    },
    // Multiline with name near paid
    {
      summary: 'Screen-3',
      description: '8 guests\nAlex Johnson\nPaid: 1200',
      expected: {
        theatreName: 'Screen-3',
        customerName: 'Alex Johnson',
        guests: 8,
        phone: undefined,
        cashAmount: 0,
        upiAmount: 1200,
        totalAmount: 1200,
        pending: 0
      }
    },
    // Inline payment format with pending
    {
      summary: 'DREAM',
      description: '2 guests\nBhavana Paid :750.00,pending:429\n7619447949',
      expected: {
        theatreName: 'DREAM',
        customerName: 'Bhavana',
        guests: 2,
        phone: '7619447949',
        cashAmount: 0,
        upiAmount: 750,
        totalAmount: 1179,
        pending: 429
      }
    },
    // COSMOS Booking format with Akhil
    {
      summary: 'COSMOS',
      description: '2 guests\nCOSMOS Booking: Akhil Paid: 750.00, pending : 1019\n+91 861-8475181',
      expected: {
        theatreName: 'COSMOS',
        customerName: 'Akhil',
        guests: 2,
        phone: '8618475181',
        cashAmount: 0,
        upiAmount: 750,
        totalAmount: 1769,
        pending: 1019
      }
    },
    // Test case for the problematic phone number
    {
      summary: 'TEST',
      description: '1 guest\nTest User\n+91 0962050-9390',
      expected: {
        theatreName: 'TEST',
        customerName: 'Test User',
        guests: 1,
        phone: '9620509390',
        cashAmount: 0,
        upiAmount: 0,
        totalAmount: 0,
        pending: 0
      }
    }
  ];

  console.log('\n=== Testing Calendar Event Parsing ===');
  let passed = 0;
  let failed = 0;

  for (let i = 0; i < testCases.length; i++) {
    const testCase = testCases[i];
    const result = parseEventToBooking(testCase.summary, testCase.description, ['DREAM', 'COSMOS', 'Screen-1', 'Screen-2', 'Screen-3', 'Theatre-2']);

    console.log(`\nTest Case ${i + 1}:`);
    console.log('Input:', { summary: testCase.summary, description: testCase.description });
    console.log('Expected:', testCase.expected);
    console.log('Result:', result);

    if (result) {
      const isMatch =
        result.theatreName === testCase.expected.theatreName &&
        result.customerName === testCase.expected.customerName &&
        result.guests === testCase.expected.guests &&
        result.phone === testCase.expected.phone &&
        Math.abs(result.cashAmount - testCase.expected.cashAmount) < 0.01 &&
        Math.abs(result.upiAmount - testCase.expected.upiAmount) < 0.01 &&
        Math.abs(result.totalAmount - testCase.expected.totalAmount) < 0.01 &&
        Math.abs(result.pending - testCase.expected.pending) < 0.01;

      if (isMatch) {
        console.log('✅ PASSED');
        passed++;
      } else {
        console.log('❌ FAILED');
        failed++;
      }
    } else {
      console.log('❌ FAILED - No result returned');
      failed++;
    }
  }

  console.log(`\n=== Test Results: ${passed}/${testCases.length} passed ===\n`);
  return { passed, failed, total: testCases.length };
}

/**
 * Main sync function: fetch events from Google Calendar and create/update bookings
 */
export async function syncGoogleCalendarToBookings(options: SyncOptions = {}) {
  console.log('Starting Google Calendar sync with options:', options);

  // Check if sync is enabled
  if (!(await isSyncEnabled())) {
    return {
      ok: false,
      message: 'Calendar sync is disabled in integration settings',
      scanned: 0,
      created: 0,
      updated: 0
    };
  }

  // Get Google Calendar client
  const calendar = await getCalendarClient();
  if (!calendar) {
    throw new Error('Google Calendar client not available. Please authorize the application first.');
  }

  // Fetch existing theater names from configuration for validation
  let validTheaterNames: string[] = [];
  try {
    const config = await storage.getConfig();
    validTheaterNames = config.theatres || [];
    console.log('Valid theater names for validation:', validTheaterNames);
  } catch (error) {
    console.error('Error fetching theater configuration:', error);
    // Continue without validation if config fetch fails
  }

  // Set up time window [today, today + syncWindowDays]
  const today = new Date();
  const syncWindowDays = await getSyncWindowDays();
  const endDate = new Date(today);
  endDate.setDate(today.getDate() + syncWindowDays);

  const timeMin = options.timeMin || today.toISOString();
  const timeMax = options.timeMax || endDate.toISOString();
  const calendarId = options.calendarId || 'primary';

  console.log(`Fetching events from ${timeMin} to ${timeMax} for calendar ${calendarId}`);

  try {
    // Fetch events from Google Calendar
    const response = await calendar.events.list({
      calendarId,
      timeMin,
      timeMax,
      singleEvents: true,
      orderBy: 'startTime',
      maxResults: 2500 // Reasonable limit
    });

    const events = response.data.items || [];
    console.log(`Found ${events.length} events in calendar`);

    let scanned = 0;
    let created = 0;
    let updated = 0;
    let skipped = 0;
    const skipReasons: { summary: string; reason: string }[] = [];

    for (const event of events) {
      if (!event.start?.dateTime || !event.end?.dateTime) {
        // Skip all-day events
        continue;
      }

      scanned++;

      const summary = event.summary || '';
      const description = event.description || '';

      // Parse event to booking data
      const bookingData = parseEventToBooking(summary, description, validTheaterNames);
      if (!bookingData) {
        skipped++;
        const firstWord = (summary.split(/\s+/)[0] || '').trim();
        let reason = 'Could not parse event format';

        // Check if it's a theater name validation issue
        if (validTheaterNames.length > 0 && firstWord) {
          const normalizedFirstWord = firstWord.toLowerCase();
          const matchedTheater = validTheaterNames.find(t =>
            t.toLowerCase().trim() === normalizedFirstWord
          );
          if (!matchedTheater) {
            reason = `Theater name "${firstWord}" not found in configured theaters: [${validTheaterNames.join(', ')}]`;
          } else {
            reason = 'Could not parse event format (theater name is valid but parsing failed)';
          }
        } else if (validTheaterNames.length === 0) {
          reason = 'Could not parse event format (no theater validation configured)';
        } else if (!firstWord) {
          reason = 'Event summary is empty or invalid';
        }

        skipReasons.push({ summary, reason });
        console.log(`⚠️ [${skipped}/${scanned}] Skipping event "${summary}"`);
        console.log(`   Reason: ${reason}`);
        continue;
      }

      // Additional phone number validation - skip booking if phone exists but is invalid
      // Allow bookings without phone numbers (phone is optional), but if phone is present, it must be valid
      if (bookingData.phone && (!/^\d{10}$/.test(bookingData.phone) || bookingData.hasInvalidPhone)) {
        skipped++;
        let reason = 'Invalid phone number format';
        if (bookingData.hasInvalidPhone) {
          reason = 'Phone number found but could not be parsed correctly';
        } else if (bookingData.phone && !/^\d{10}$/.test(bookingData.phone)) {
          reason = `Phone number format is invalid: "${bookingData.phone}" (must be exactly 10 digits)`;
        }

        skipReasons.push({ summary, reason });
        console.log(`⚠️ [${skipped}/${scanned}] Skipping event "${summary}"`);
        console.log(`   Reason: ${reason}`);
        console.log(`   Original description: ${description}`);
        continue;
      }

      // Log successful phone parsing for debugging
      if (bookingData.phone) {
        console.log(`✅ Phone parsed successfully: ${bookingData.phone}`);
      }

      // Compute booking date and time slot
      const { bookingDate, timeSlot } = computeBookingDateTime(event.start.dateTime, event.end.dateTime);

      console.log(`Processing event: ${summary} -> ${bookingData.theatreName}, ${bookingData.customerName}, ${bookingData.guests} guests`);

      // Upsert logic: check if booking exists for this Theatre + Date + Time Slot
      // Changed from Phone + Date + Slot to Theatre + Date + Slot
      let existingBooking = null;

      existingBooking = await storage.getBookingByTheatreDateAndSlot(
        bookingData.theatreName,
        bookingDate,
        timeSlot
      );


      if (existingBooking) {
        // Skip locked bookings - they were manually edited and should not be overwritten
        // Handle both boolean (true/false) and integer (1/0) values from database
        const isLocked = existingBooking.isLocked === true || (existingBooking.isLocked as any) === 1;

        console.log(`Checking lock for booking ${existingBooking.id}: isLocked=${existingBooking.isLocked} (${typeof existingBooking.isLocked}), resolved=${isLocked}`);

        if (isLocked) {
          console.log(`🔒 Skipping locked booking ${existingBooking.id} for ${bookingData.customerName} - booking was manually edited`);
          continue;
        }

        // Update existing booking with specific rules
        const updateData: any = {};

        // Replace payment amounts if parsed
        if (bookingData.totalAmount > 0) {
          updateData.totalAmount = bookingData.totalAmount;
          updateData.cashAmount = bookingData.cashAmount;
          updateData.upiAmount = bookingData.upiAmount;
        }

        // Update guests if different
        if (bookingData.guests !== existingBooking.guests) {
          updateData.guests = bookingData.guests;
        }

        // Only overwrite customer name if existing is empty/generic
        const isGenericName = !existingBooking.customerName ||
          ['Walk-in', 'Guest', 'Customer'].includes(existingBooking.customerName.trim());
        if (isGenericName && bookingData.customerName !== 'Walk-in') {
          updateData.customerName = bookingData.customerName;
        }

        // Preserve phone if existing is present, otherwise use parsed phone
        if (!existingBooking.phoneNumber && bookingData.phone) {
          updateData.phoneNumber = bookingData.phone;
        }

        // Update theatre name if changed
        if (bookingData.theatreName !== existingBooking.theatreName) {
          updateData.theatreName = bookingData.theatreName;
        }

        // Only update if we have changes
        if (Object.keys(updateData).length > 1) { // More than just updatedAt
          await storage.updateBooking(existingBooking.id, updateData);
          updated++;
          console.log(`Updated booking ${existingBooking.id} for ${bookingData.customerName}`);
        }
      } else {
        // Create new booking
        try {
          const newBooking = await storage.createBooking({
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

          created++;
          console.log(`✅ Created new booking ${newBooking.id} for ${bookingData.customerName} (${bookingData.theatreName}, ${timeSlot})`);
        } catch (error: any) {
          console.error(`❌ Failed to create booking for "${summary}":`, error.message || error);
          console.error(`   Booking data:`, {
            theatreName: bookingData.theatreName,
            customerName: bookingData.customerName,
            guests: bookingData.guests,
            phone: bookingData.phone || 'none',
            bookingDate,
            timeSlot
          });
          // Continue processing other events even if one fails
        }
      }
    }

    console.log(`\n📊 Sync Summary:`);
    console.log(`   Scanned: ${scanned} events`);
    console.log(`   Created: ${created} bookings`);
    console.log(`   Updated: ${updated} bookings`);
    console.log(`   Skipped: ${skipped} events`);

    if (skipped > 0 && skipReasons.length > 0) {
      console.log(`\n⚠️  Skipped Events (showing first 5):`);
      skipReasons.slice(0, 5).forEach(({ summary, reason }, idx) => {
        console.log(`   ${idx + 1}. "${summary}"`);
        console.log(`      Reason: ${reason}`);
      });
      if (skipReasons.length > 5) {
        console.log(`   ... and ${skipReasons.length - 5} more`);
      }
      console.log(`\n💡 Tip: Check that event summaries start with a valid theater name.`);
      if (validTheaterNames.length > 0) {
        console.log(`   Configured theaters: ${validTheaterNames.join(', ')}`);
      } else {
        console.log(`   No theaters configured - any theater name should work.`);
      }
    }

    return {
      ok: true,
      scanned,
      created,
      updated,
      skipped,
      message: skipped > 0
        ? `Sync completed: ${created} created, ${updated} updated, ${skipped} skipped. Check logs for details.`
        : `Sync completed successfully`
    };

  } catch (error) {
    console.error('Error during calendar sync:', error);
    throw error;
  }
}
