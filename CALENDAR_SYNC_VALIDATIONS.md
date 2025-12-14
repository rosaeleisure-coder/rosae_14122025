# Calendar Sync Validations - Complete Checklist

This document lists **ALL validations** performed before creating and storing a booking when clicking the "Sync from Calendar" button on the All Bookings page.

## Flow Overview

1. **Frontend**: User clicks "Sync from Calendar" button
2. **API Route**: `POST /api/calendar/sync` (requires authentication)
3. **Calendar Sync Service**: `syncGoogleCalendarToBookings()` function
4. **Event Parsing**: `parseEventToBooking()` function
5. **Booking Creation**: `storage.createBooking()` function
6. **Database Storage**: SQL insert with schema validation

---

## 1. Authentication & Authorization Validations

### Route Level (`/api/calendar/sync`)
- ✅ **Authentication Required**: `isAuthenticated` middleware checks for valid session
- ✅ **User Session**: Must have valid session with user claims
- ❌ **No Role Check**: Any authenticated user can trigger sync

---

## 2. Sync Configuration Validations

### Sync Enabled Check
- ✅ **Sync Status**: Checks if calendar sync is enabled in integration settings
  - Location: `isSyncEnabled()` function
  - Config path: `config.integrationSettings?.calendarSyncEnabled`
  - **Action if disabled**: Returns error without syncing
  - Default: `true` if config cannot be read

### Google Calendar Client
- ✅ **Calendar Client Available**: Must have valid Google Calendar OAuth token
  - Location: `getCalendarClient()` function
  - **Action if unavailable**: Throws error "Google Calendar client not available"

### Sync Window
- ✅ **Time Window**: Fetches events from `today` to `today + syncWindowDays`
  - Config: `config.integrationSettings?.syncWindowDays`
  - Default: `30 days` if not configured
  - Max results: `2500 events`

---

## 3. Event-Level Validations

### Event Structure
- ✅ **Event Must Have DateTime**: Skips all-day events
  - Validation: `!event.start?.dateTime || !event.end?.dateTime`
  - **Action**: Event is skipped (not counted in scanned)

### Event Content
- ✅ **Event Summary**: Must exist (can be empty string)
- ✅ **Event Description**: Optional (defaults to empty string)

---

## 4. Theater Name Validations

### Theater Name Parsing
- ✅ **Theater Name Extraction**: Extracted from first token of first line
  - Format: First word of event summary
  - Default: `'Screen-1'` if summary is empty

### Theater Name Validation (Conditional)
- ✅ **Configuration Check**: Only validates if theaters are configured
  - Location: `validTheaterNames` from `storage.getConfig()`
  - Config path: `config.theatres` array
  
- ✅ **Theater Name Match**: If theaters are configured, name must match
  - Validation: Case-insensitive match against configured theaters
  - Normalization: `theatreName.toLowerCase().trim()`
  - **Action if invalid**: Event is skipped, reason logged
  - **Action if not configured**: Any theater name is accepted (no validation)

### Theater Name Case Correction
- ✅ **Case Normalization**: Uses exact case from configuration
  - If match found: Uses configured theater name (preserves case)
  - If no match: Uses parsed name as-is

---

## 5. Customer Name Validations

### Customer Name Parsing
- ✅ **Default Value**: `'Walk-in'` if not found
- ✅ **Multiple Parsing Attempts**:
  1. Look for "Booking: Name" pattern
  2. Look for "Booking: Name Paid:" pattern
  3. Look for inline format "Name Paid: amount"
  4. Look in previous lines if "Paid" is found

### Customer Name Validation
- ✅ **Required Field**: Must exist (defaults to 'Walk-in')
- ✅ **Minimum Length**: Must be at least 1 character (enforced by schema)
- ✅ **Schema Validation**: `z.string().min(1, "Customer name is required")`

---

## 6. Guest Count Validations

### Guest Count Parsing
- ✅ **Pattern Matching**: Looks for "N guests" pattern
  - Regex: `/(\d+)\s*guests?/i`
  - Case-insensitive

### Guest Count Validation
- ✅ **Default Value**: `2` if not found or invalid
- ✅ **Minimum Value**: Must be at least 1 (enforced by schema)
- ✅ **Schema Validation**: `z.coerce.number().min(1)`
- ✅ **Type Conversion**: Parsed as integer

---

## 7. Phone Number Validations

### Phone Number Parsing
- ✅ **Pattern Matching**: Multiple patterns attempted
  1. Pattern: `/(?:^|\W)([\d\s\-\+\(\)]{7,20})(?:$|\W)/`
  2. Fallback: `/(\d{7,15})/`

### Phone Number Normalization
- ✅ **Step 1**: Remove all non-digit characters except `+`
- ✅ **Step 2**: Handle `+91` prefix (remove if present)
- ✅ **Step 3**: Handle `91` prefix if length >= 12 (remove if present)
- ✅ **Step 4**: Remove leading zeros
- ✅ **Step 5**: Ensure exactly 10 digits (take last 10 if more)

### Phone Number Validation
- ✅ **Format Validation**: Must be exactly 10 digits
  - Regex: `/^\d{10}$/`
  - **Action if invalid**: Event is skipped, booking is NOT created
- ✅ **Optional Field**: Phone number is optional (bookings can be created without phone)
- ✅ **Invalid Phone Handling**: If phone exists but is invalid, booking creation is SKIPPED
  - Location: Calendar sync function
  - Validation: `bookingData.phone && (!/^\d{10}$/.test(bookingData.phone) || bookingData.hasInvalidPhone)`
  - **Action**: Skips event, does NOT create booking, adds to skip reasons
  - **Reason**: "Invalid phone number format" or "Phone number found but could not be parsed correctly"
- ✅ **Schema Validation**: `z.string().min(10).max(15).optional()`
  - Minimum: 10 characters
  - Maximum: 15 characters
  - Optional: Yes

---

## 8. Payment Amount Validations

### Payment Parsing
- ✅ **Cash Amount**: Looks for "Paid: X cash" pattern
  - Regex: `/paid:\s*(\d+(?:\.\d+)?)\s*cash/i`
- ✅ **UPI Amount**: Looks for "Paid: X" pattern (if not cash)
  - Regex: `/paid:\s*(\d+(?:\.\d+)?)(?!\s*cash)/i`
- ✅ **Pending Amount**: Looks for "pending: Y" pattern
  - Regex: `/pending\s*:\s*(\d+(?:\.\d+)?)/i`
- ✅ **Inline Format**: Supports "Name Paid: amount, pending: amount" format
  - Regex: `/^(.+?)\s+paid\s*[:\s]\s*(\d+(?:\.\d+)?)\s*(?:cash)?(?:[,\s]*pending\s*[:\s]\s*(\d+(?:\.\d+)?))?/i`

### Payment Validation
- ✅ **Default Values**: All amounts default to `0` if not found
- ✅ **Minimum Value**: All amounts must be >= 0
  - Schema: `z.coerce.number().min(0)`
- ✅ **Type Conversion**: All amounts converted to numbers
- ✅ **Total Amount Calculation**: `totalAmount = cashAmount + upiAmount + pending`
- ✅ **Zero Amount Allowed**: Bookings with 0 amount are allowed (influencer bookings)

---

## 9. Booking Date & Time Slot Validations

### Date/Time Extraction
- ✅ **Booking Date**: Extracted from event start time
  - Format: `YYYY-MM-DD` (first 10 characters of ISO string)
  - Source: `event.start.dateTime`
- ✅ **Time Slot**: Extracted from event start/end times
  - Format: `HH:MM-HH:MM` (from ISO string positions 11-16)
  - Source: `event.start.dateTime` and `event.end.dateTime`

### Date/Time Validation
- ✅ **Required Fields**: Both `bookingDate` and `timeSlot` are required
- ✅ **Database Constraint**: `booking_date TEXT NOT NULL`
- ✅ **Database Constraint**: `time_slot TEXT NOT NULL`

---

## 10. Booking Data Completeness Validations

### Minimum Required Data
- ✅ **Theater Name**: Required (validated earlier)
- ✅ **Customer Name**: Required (defaults to 'Walk-in')
- ✅ **Validation Check**: `if (theatreName && customerName)`
  - **Action if missing**: Event is skipped, returns `null`

### Optional Data
- ✅ **Phone Number**: Optional
- ✅ **Payment Amounts**: Optional (default to 0)
- ✅ **Guest Count**: Optional (defaults to 2)

---

## 11. Existing Booking Validations

### Duplicate Check
- ✅ **Phone + Date + Time Slot**: Checks for existing booking
  - Location: `storage.getBookingByPhoneDateAndSlot()`
  - Only checked if phone number exists
  - **Action if found**: Updates existing booking instead of creating new

### Locked Booking Check
- ✅ **Is Locked**: Checks if existing booking is locked
  - Validation: `existingBooking.isLocked === true || existingBooking.isLocked === 1`
  - **Action if locked**: Booking is skipped, not updated
  - Reason: "booking was manually edited"

### Update Logic Validations
- ✅ **Payment Update**: Only updates if `totalAmount > 0`
- ✅ **Guest Update**: Only updates if different from existing
- ✅ **Customer Name Update**: Only updates if existing is generic
  - Generic names: `['Walk-in', 'Guest', 'Customer']`
  - Only updates if new name is not 'Walk-in'
- ✅ **Phone Update**: Only updates if existing is empty
- ✅ **Theater Update**: Always updates if changed
- ✅ **Change Detection**: Only updates if changes exist (more than just `updatedAt`)

---

## 12. Schema Validations (Zod)

### insertBookingSchema Validations
- ✅ **guests**: `z.coerce.number().min(1)`
- ✅ **customerName**: `z.string().min(1, "Customer name is required")`
- ✅ **phoneNumber**: `z.string().min(10).max(15).optional()`
- ✅ **age**: `z.coerce.number().min(1).max(120).optional()`
- ✅ **totalAmount**: `z.coerce.number().min(0)`
- ✅ **cashAmount**: `z.coerce.number().min(0)`
- ✅ **upiAmount**: `z.coerce.number().min(0)`
- ✅ **snacksAmount**: `z.coerce.number().min(0).optional()`
- ✅ **snacksCash**: `z.coerce.number().min(0).optional()`
- ✅ **snacksUpi**: `z.coerce.number().min(0).optional()`
- ✅ **isEighteenPlus**: `z.boolean().default(true)`
- ✅ **visited**: `z.boolean().default(true)`

**Note**: Calendar sync does NOT use Zod schema validation directly. It bypasses schema validation and calls `storage.createBooking()` directly.

---

## 13. Database Constraints

### NOT NULL Constraints
- ✅ **id**: TEXT PRIMARY KEY (auto-generated UUID)
- ✅ **theatre_name**: TEXT NOT NULL
- ✅ **time_slot**: TEXT NOT NULL
- ✅ **guests**: INTEGER NOT NULL
- ✅ **customer_name**: TEXT NOT NULL
- ✅ **total_amount**: REAL NOT NULL DEFAULT 0
- ✅ **cash_amount**: REAL NOT NULL DEFAULT 0
- ✅ **upi_amount**: REAL NOT NULL DEFAULT 0
- ✅ **booking_date**: TEXT NOT NULL
- ✅ **is_eighteen_plus**: INTEGER NOT NULL DEFAULT 1
- ✅ **visited**: INTEGER NOT NULL DEFAULT 1
- ✅ **repeat_count**: INTEGER NOT NULL DEFAULT 0

### Optional Fields (NULL allowed)
- ✅ **phone_number**: TEXT (nullable)
- ✅ **age**: INTEGER (nullable)
- ✅ **created_by**: TEXT (nullable, foreign key to users)

### Foreign Key Constraints
- ✅ **created_by**: References `users(id)`
- ✅ **refund_requested_by**: References `users(id)`
- ✅ **refund_approved_by**: References `users(id)`

### Default Values
- ✅ **total_amount**: 0
- ✅ **cash_amount**: 0
- ✅ **upi_amount**: 0
- ✅ **snacks_amount**: 0
- ✅ **snacks_cash**: 0
- ✅ **snacks_upi**: 0
- ✅ **is_eighteen_plus**: 1 (true)
- ✅ **visited**: 1 (true)
- ✅ **repeat_count**: 0
- ✅ **refund_status**: 'none'
- ✅ **refund_amount**: 0
- ✅ **review_flag**: 0 (false)
- ✅ **cdl_completed**: 0 (false)
- ✅ **is_locked**: 0 (false)

---

## 14. Calendar Sync Default Values

### Values Set by Calendar Sync
- ✅ **isEighteenPlus**: `true` (always)
- ✅ **visited**: `true` (always)
- ✅ **repeatCount**: `0` (will be recalculated after creation)
- ✅ **createdBy**: `null` (system-generated)
- ✅ **snacksAmount**: `0`
- ✅ **snacksCash**: `0`
- ✅ **snacksUpi**: `0`

---

## 15. Error Handling & Logging

### Validation Failures
- ✅ **Event Skipped**: Logged with reason
- ✅ **Theater Name Invalid**: Logged with suggested theaters
- ✅ **Phone Number Invalid**: Logged, booking created without phone
- ✅ **Parse Failure**: Logged with event summary
- ✅ **Booking Creation Failure**: Logged with error message and booking data

### Success Logging
- ✅ **Phone Parsed**: Logged when phone is successfully parsed
- ✅ **Booking Created**: Logged with booking ID and customer name
- ✅ **Booking Updated**: Logged with booking ID and customer name
- ✅ **Sync Summary**: Logged with counts (scanned, created, updated, skipped)

---

## 16. Post-Creation Validations

### Repeat Count Recalculation
- ✅ **Automatic Recalculation**: After booking creation, repeat counts are recalculated
  - Location: `storage.createBooking()`
  - Function: `recalculateRepeatCountsForPhoneNumber()`
  - **Action**: Updates all bookings with same phone number

### Cash Transaction Creation
- ✅ **Cash Amount > 0**: Creates cash transaction if `cashAmount > 0`
  - Location: `storage.createBooking()`
  - Function: `createCashTransactionFromBooking()`
  - **Action**: Creates transaction record for cash payment

---

## Summary of Validation Points

### Critical Validations (Must Pass)
1. ✅ Authentication (session required)
2. ✅ Sync enabled
3. ✅ Google Calendar client available
4. ✅ Event has dateTime (not all-day)
5. ✅ Theater name valid (if theaters configured)
6. ✅ Customer name exists (defaults to 'Walk-in')
7. ✅ Guest count >= 1 (defaults to 2)
8. ✅ Booking date exists
9. ✅ Time slot exists
10. ✅ Database constraints (NOT NULL fields)

### Optional Validations (Can Fail Gracefully)
1. ⚠️ Payment amounts (default to 0)
2. ⚠️ Theater name (if not configured, any name accepted)

### Strict Validations (Booking Skipped if Invalid)
1. 🚫 Phone number format (if phone exists but is invalid, booking is NOT created)

### Conditional Validations
1. 🔒 Locked booking check (only for updates)
2. 🔒 Duplicate check (only if phone exists)
3. 🔒 Theater name validation (only if theaters configured)

---

## Validation Flow Diagram

```
User Clicks "Sync from Calendar"
    ↓
[1] Authentication Check
    ↓ (if authenticated)
[2] Sync Enabled Check
    ↓ (if enabled)
[3] Google Calendar Client Check
    ↓ (if available)
[4] Fetch Events from Calendar
    ↓
For each event:
    [5] Event has dateTime? → Skip if no
    ↓
    [6] Parse Event to Booking Data
        ├─ [6a] Theater Name Validation
        ├─ [6b] Customer Name Parsing
        ├─ [6c] Guest Count Parsing
        ├─ [6d] Phone Number Parsing & Validation
        └─ [6e] Payment Amount Parsing
    ↓
    [7] Minimum Data Check (theater + customer)
    ↓ (if valid)
    [8] Phone Number Format Check
    ↓ (skip if phone exists but is invalid, continue if valid or no phone)
    [9] Extract Booking Date & Time Slot
    ↓
    [10] Check for Existing Booking
        ├─ [10a] Locked? → Skip if yes
        └─ [10b] Update existing or create new
    ↓
    [11] Create/Update Booking
        ├─ [11a] Database Constraints
        ├─ [11b] Default Values
        └─ [11c] Repeat Count Recalculation
    ↓
    [12] Create Cash Transaction (if cash > 0)
    ↓
[13] Return Sync Summary
```

---

## Notes

1. **Schema Validation Bypass**: Calendar sync calls `storage.createBooking()` directly, which does NOT use Zod schema validation. It directly inserts into the database.

2. **Lenient Validation**: Calendar sync is designed to be lenient - it will create bookings with minimal data (theater name + customer name) and default values for everything else.

3. **Phone Number Handling**: If a phone number is present in the event but is invalid, the booking creation is skipped. This ensures data quality - if phone is provided, it must be valid. Bookings without phone numbers are still allowed.

4. **Theater Name Validation**: Only validates if theaters are configured. If not configured, any theater name is accepted.

5. **Locked Bookings**: Locked bookings are never updated by calendar sync, even if data changes in the calendar.

6. **Repeat Counts**: Repeat counts are automatically recalculated after booking creation, but the initial value is set to 0.

7. **Error Handling**: Individual booking creation failures do not stop the sync process. Errors are logged and the process continues with the next event.

