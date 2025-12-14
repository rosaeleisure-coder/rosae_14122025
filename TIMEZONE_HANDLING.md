# Timezone Handling - Asia/Kolkata (IST)

## Overview

The reminder system properly handles timezone conversion between Google Calendar (UTC) and Asia/Kolkata (IST, UTC+5:30).

## Timezone Flow

```
Google Calendar Event (UTC)
        ↓
Calendar Event Processor
        ↓
Convert to Asia/Kolkata (IST)
        ↓
Store in Database (IST)
        ↓
Reminder Service (IST calculations)
        ↓
WhatsApp Messages (IST times)
```

## Implementation Details

### 1. Calendar Event Processing

**File**: `server/calendar-event-processor.ts`

**Function**: `parseShowDateTime()`

```typescript
// Google Calendar provides UTC times
const startUTC = new Date(startDateTime);  // e.g., "2024-11-15T09:30:00Z"

// Convert to Asia/Kolkata timezone
const startIST = new Date(startUTC.toLocaleString('en-US', { 
  timeZone: 'Asia/Kolkata' 
}));

// Result: 3:00 PM IST (from 9:30 AM UTC)
```

**Example Conversion**:
- Google Calendar: `2024-11-15T09:30:00Z` (9:30 AM UTC)
- Stored in DB: `show_date: 2024-11-15`, `show_start_time: 15:00` (3:00 PM IST)

### 2. Reminder Time Calculations

**File**: `server/reminder-service.ts`

**Function**: `getNowInIST()`

```typescript
// Always get current time in IST
const now = getNowInIST();

// Calculate time windows in IST
const windowStart = new Date(now.getTime() + 55 * 60 * 1000);
const windowEnd = new Date(now.getTime() + 65 * 60 * 1000);
```

**Function**: `calculateShowStartDatetime()`

```typescript
// Database stores times in IST
// Convert stored IST time to Date object for comparison
const showDateTime = calculateShowStartDatetime(
  booking.showDate,      // "2024-11-15"
  booking.showStartTime  // "15:00"
);
// Result: Date object representing 3:00 PM IST
```

### 3. Day-Before Reminder

**Calculation**:
```typescript
const now = getNowInIST();  // Current time in IST
const tomorrow = new Date(now);
tomorrow.setDate(tomorrow.getDate() + 1);
// Tomorrow's date in IST
```

**Example**:
- Current time: Nov 15, 2024 12:00 PM IST
- Tomorrow: Nov 16, 2024
- Finds bookings with `show_date = '2024-11-16'`

### 4. 1-Hour Reminder

**Calculation**:
```typescript
const now = getNowInIST();  // e.g., 2:00 PM IST
const windowStart = now + 55 minutes;  // 2:55 PM IST
const windowEnd = now + 65 minutes;    // 3:05 PM IST
```

**Example**:
- Current time: 2:00 PM IST
- Window: 2:55 PM - 3:05 PM IST
- Finds bookings with show time between 2:55 PM and 3:05 PM IST

### 5. 30-Minute Reminder

**Calculation**:
```typescript
const now = getNowInIST();  // e.g., 2:30 PM IST
const windowStart = now + 25 minutes;  // 2:55 PM IST
const windowEnd = now + 35 minutes;    // 3:05 PM IST
```

**Example**:
- Current time: 2:30 PM IST
- Window: 2:55 PM - 3:05 PM IST
- Finds bookings with show time between 2:55 PM and 3:05 PM IST

## Timezone Conversion Examples

### Example 1: Morning Show

**Google Calendar**:
- Start: `2024-11-16T04:00:00Z` (4:00 AM UTC)
- End: `2024-11-16T05:00:00Z` (5:00 AM UTC)

**Stored in Database**:
- `show_date`: `2024-11-16`
- `show_start_time`: `09:30` (9:30 AM IST)
- `show_end_time`: `10:30` (10:30 AM IST)

**Reminders**:
- Day-before: Nov 15 at 12:00 PM IST
- 1-hour: Nov 16 at 8:30 AM IST
- 30-minute: Nov 16 at 9:00 AM IST

### Example 2: Evening Show

**Google Calendar**:
- Start: `2024-11-16T09:30:00Z` (9:30 AM UTC)
- End: `2024-11-16T10:30:00Z` (10:30 AM UTC)

**Stored in Database**:
- `show_date`: `2024-11-16`
- `show_start_time`: `15:00` (3:00 PM IST)
- `show_end_time`: `16:00` (4:00 PM IST)

**Reminders**:
- Day-before: Nov 15 at 12:00 PM IST
- 1-hour: Nov 16 at 2:00 PM IST
- 30-minute: Nov 16 at 2:30 PM IST

### Example 3: Late Night Show

**Google Calendar**:
- Start: `2024-11-16T16:00:00Z` (4:00 PM UTC)
- End: `2024-11-16T17:00:00Z` (5:00 PM UTC)

**Stored in Database**:
- `show_date`: `2024-11-16`
- `show_start_time`: `21:30` (9:30 PM IST)
- `show_end_time`: `22:30` (10:30 PM IST)

**Reminders**:
- Day-before: Nov 15 at 12:00 PM IST
- 1-hour: Nov 16 at 8:30 PM IST
- 30-minute: Nov 16 at 9:00 PM IST

## Edge Cases

### Case 1: Midnight Crossing

**Google Calendar**:
- Start: `2024-11-15T18:45:00Z` (6:45 PM UTC)
- End: `2024-11-15T19:45:00Z` (7:45 PM UTC)

**Stored in Database**:
- `show_date`: `2024-11-16` (next day in IST!)
- `show_start_time`: `00:15` (12:15 AM IST)
- `show_end_time`: `01:15` (1:15 AM IST)

**Reminders**:
- Day-before: Nov 15 at 12:00 PM IST
- 1-hour: Nov 15 at 11:15 PM IST
- 30-minute: Nov 15 at 11:45 PM IST

### Case 2: DST (Not Applicable)

India does not observe Daylight Saving Time, so IST is always UTC+5:30 year-round.

## Verification

### Check Timezone Conversion

```bash
# Create a test booking via Google Calendar
# Event time: 2024-11-16 09:30:00 UTC

# Check database
sqlite3 your-database.db "SELECT show_date, show_start_time FROM bookings WHERE id='test-booking-id';"

# Expected output:
# 2024-11-16|15:00  (3:00 PM IST)
```

### Check Logs

```bash
# Look for timezone conversion logs
tail -f logs/application.log | grep "Timezone conversion"

# Expected output:
# 🌍 Timezone conversion: UTC 2024-11-16T09:30:00Z → IST 2024-11-16 15:00
```

### Test Reminder Timing

```bash
# Create booking for 1 hour from now
# Current time: 2:00 PM IST
# Booking time: 3:00 PM IST

# Call 1-hour reminder endpoint
curl -X POST http://localhost:5000/api/reminders/one-hour \
  -H "X-ROSAE-SECRET: your-secret"

# Check logs for time window
# Expected: Looking for bookings between 2:55 PM and 3:05 PM IST
```

## Troubleshooting

### Issue: Reminders sent at wrong time

**Check**:
1. Server timezone: `date` (should show IST or UTC)
2. Database times: Check `show_date` and `show_start_time`
3. Logs: Look for "Timezone conversion" messages

**Solution**:
- Ensure server is configured for Asia/Kolkata timezone
- Or rely on application-level timezone handling (already implemented)

### Issue: Day-before reminder sent on wrong day

**Check**:
1. Current time in IST: `date -u` vs `TZ='Asia/Kolkata' date`
2. Tomorrow's date calculation in logs

**Solution**:
- Verify `getNowInIST()` returns correct IST time
- Check Cloud Scheduler is set to Asia/Kolkata timezone

### Issue: Google Calendar times not converting

**Check**:
1. Google Calendar event format
2. Logs for "Timezone conversion" messages
3. Database values for `show_date` and `show_start_time`

**Solution**:
- Verify Google Calendar events have `dateTime` field (not `date`)
- Check `parseShowDateTime()` function is being called

## Testing Timezone Conversion

### Test 1: Create Event in Google Calendar

```javascript
// Google Calendar API format
{
  "summary": "Screen-1 - 2 guests - Test User (9876543210)",
  "start": {
    "dateTime": "2024-11-16T09:30:00Z",  // 9:30 AM UTC
    "timeZone": "UTC"
  },
  "end": {
    "dateTime": "2024-11-16T10:30:00Z",  // 10:30 AM UTC
    "timeZone": "UTC"
  }
}
```

**Expected in Database**:
```sql
show_date: 2024-11-16
show_start_time: 15:00  -- 3:00 PM IST
show_end_time: 16:00    -- 4:00 PM IST
```

### Test 2: Verify Reminder Timing

```bash
# Current time: 2:00 PM IST (08:30 UTC)
# Booking time: 3:00 PM IST (09:30 UTC)

# Call 1-hour reminder
curl -X POST http://localhost:5000/api/reminders/one-hour \
  -H "X-ROSAE-SECRET: your-secret"

# Expected: Reminder sent (booking is in 55-65 minute window)
```

## Summary

✅ **Google Calendar UTC → Asia/Kolkata IST conversion implemented**  
✅ **All time calculations use IST**  
✅ **Reminder windows calculated in IST**  
✅ **Database stores times in IST**  
✅ **Logs show timezone conversions**  

The system properly handles timezone conversion at every step, ensuring reminders are sent at the correct times in Asia/Kolkata timezone.
