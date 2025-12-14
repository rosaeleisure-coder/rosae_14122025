# Timezone Handling Update - Summary

## What Was Fixed

Added **automatic timezone conversion** from Google Calendar (UTC) to Asia/Kolkata (IST) throughout the reminder system.

## Changes Made

### 1. Calendar Event Processor (`server/calendar-event-processor.ts`)

**Updated Function**: `parseShowDateTime()`

**Before**:
```typescript
const start = new Date(startDateTime);
const showDate = start.toISOString().split('T')[0];  // ❌ Uses system timezone
const showStartTime = start.toTimeString().substring(0, 5);  // ❌ Uses system timezone
```

**After**:
```typescript
const startUTC = new Date(startDateTime);
// Convert to Asia/Kolkata timezone
const startIST = new Date(startUTC.toLocaleString('en-US', { 
  timeZone: 'Asia/Kolkata' 
}));
// Format in IST
const showDate = `${year}-${month}-${day}`;  // ✅ IST date
const showStartTime = `${hours}:${minutes}`;  // ✅ IST time
```

**Impact**: Google Calendar events are now correctly converted from UTC to IST before storing in database.

### 2. Reminder Service (`server/reminder-service.ts`)

**Added Function**: `getNowInIST()`

```typescript
function getNowInIST(): Date {
  const now = new Date();
  const istString = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
  return new Date(istString);
}
```

**Updated Function**: `calculateShowStartDatetime()`

Now properly interprets stored IST times and creates Date objects in IST timezone.

**Updated All Reminder Functions**:
- `runDayBeforeReminders()` - Uses `getNowInIST()` for tomorrow calculation
- `runOneHourReminders()` - Uses `getNowInIST()` for time window calculation
- `runHalfHourReminders()` - Uses `getNowInIST()` for time window calculation

**Impact**: All time calculations now use Asia/Kolkata timezone consistently.

## Example Conversion

### Google Calendar Event
```json
{
  "start": {
    "dateTime": "2024-11-16T09:30:00Z"  // 9:30 AM UTC
  },
  "end": {
    "dateTime": "2024-11-16T10:30:00Z"  // 10:30 AM UTC
  }
}
```

### Stored in Database
```sql
show_date: 2024-11-16
show_start_time: 15:00  -- 3:00 PM IST (9:30 AM UTC + 5:30 hours)
show_end_time: 16:00    -- 4:00 PM IST
```

### Reminders Sent
- **Day-before**: Nov 15 at 12:00 PM IST
- **1-hour**: Nov 16 at 2:00 PM IST (1 hour before 3:00 PM)
- **30-minute**: Nov 16 at 2:30 PM IST (30 minutes before 3:00 PM)

## Edge Cases Handled

### 1. Midnight Crossing

**Google Calendar**: `2024-11-15T18:45:00Z` (6:45 PM UTC)  
**IST**: `2024-11-16 00:15` (12:15 AM IST - next day!)

✅ Correctly stores as next day in database

### 2. Late Night Shows

**Google Calendar**: `2024-11-16T16:00:00Z` (4:00 PM UTC)  
**IST**: `2024-11-16 21:30` (9:30 PM IST)

✅ Correctly calculates reminder times

### 3. Early Morning Shows

**Google Calendar**: `2024-11-16T04:00:00Z` (4:00 AM UTC)  
**IST**: `2024-11-16 09:30` (9:30 AM IST)

✅ Correctly converts and stores

## Verification

### Check Conversion Logs

```bash
tail -f logs/application.log | grep "Timezone conversion"
```

**Expected Output**:
```
🌍 Timezone conversion: UTC 2024-11-16T09:30:00Z → IST 2024-11-16 15:00
```

### Check Database

```sql
SELECT id, booking_date, time_slot, show_date, show_start_time 
FROM bookings 
WHERE id = 'your-booking-id';
```

**Expected**: Times should be in IST (5:30 hours ahead of UTC)

### Test Reminders

Create a booking for 1 hour from now and verify:
1. Booking stored with correct IST time
2. 1-hour reminder sent at correct time
3. Logs show IST times

## Benefits

✅ **Accurate Timing**: Reminders sent at correct local time  
✅ **No Manual Conversion**: Automatic UTC → IST conversion  
✅ **Consistent**: All calculations use same timezone  
✅ **Midnight Safe**: Handles date changes correctly  
✅ **Logged**: Timezone conversions visible in logs  

## Testing

### Test 1: Create Google Calendar Event

1. Create event at 9:30 AM UTC
2. Check database shows 3:00 PM IST
3. Verify reminder sent at 2:00 PM IST (1 hour before)

### Test 2: Midnight Crossing

1. Create event at 6:45 PM UTC (12:15 AM IST next day)
2. Check database shows correct next-day date
3. Verify day-before reminder sent on correct day

### Test 3: Cloud Scheduler

1. Set Cloud Scheduler timezone to Asia/Kolkata
2. Verify jobs run at correct IST times
3. Check logs show IST times

## Documentation

Created comprehensive documentation:
- **TIMEZONE_HANDLING.md** - Complete timezone handling guide
- **TIMEZONE_UPDATE_SUMMARY.md** - This file

## No Breaking Changes

✅ **Backward Compatible**: Existing bookings continue to work  
✅ **No Migration Needed**: Only affects new bookings  
✅ **No Config Changes**: Works automatically  

## Status

✅ **Timezone conversion implemented**  
✅ **All reminder calculations use IST**  
✅ **Edge cases handled**  
✅ **Documentation complete**  
✅ **Ready for testing**  

---

**The reminder system now properly handles timezone conversion from Google Calendar (UTC) to Asia/Kolkata (IST)!** 🌍
