# WhatsApp Reminder System - Testing Guide

## Overview

This guide will help you test the reminder system end-to-end. Follow these steps in order to verify everything is working correctly.

## Prerequisites

- Database migration completed
- Application running
- Environment variables configured
- REMINDER_SECRET set in .env

## Task 10.1: Test Database Migration

### Step 1: Verify Migration Was Applied

```bash
# For SQLite
sqlite3 your-database.db "PRAGMA table_info(bookings);"
```

**Expected Output**: You should see these new columns:
- `confirmation_sent` (INTEGER, default 0)
- `reminder_day_before_sent` (INTEGER, default 0)
- `reminder_one_hour_sent` (INTEGER, default 0)
- `reminder_half_hour_sent` (INTEGER, default 0)
- `booking_created_at` (TEXT)
- `show_date` (TEXT)
- `show_start_time` (TEXT)
- `show_end_time` (TEXT)

### Step 2: Verify Indexes Were Created

```bash
sqlite3 your-database.db "SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='bookings';"
```

**Expected Output**: Should include:
- `idx_bookings_show_date`
- `idx_bookings_reminder_flags`
- `idx_bookings_phone_number`
- `idx_bookings_created_at`

### Step 3: Verify Existing Data

```bash
sqlite3 your-database.db "SELECT id, booking_date, time_slot, show_date, show_start_time FROM bookings LIMIT 5;"
```

**Expected**: Existing bookings should have `show_date` and `show_start_time` populated from migration.

✅ **Mark Task 10.1 as complete if all checks pass**

---

## Task 10.2: Test Immediate Confirmation

### Step 1: Create Test Booking via Calendar Sync

Create a Google Calendar event with:
- Title: "Screen-1 - 2 guests - Test User (9876543210)"
- Date: Tomorrow
- Time: 3:00 PM - 4:00 PM

Wait for calendar sync to process the event.

### Step 2: Verify Confirmation Was Sent

```bash
# Check database
sqlite3 your-database.db "SELECT id, customer_name, phone_number, confirmation_sent FROM bookings WHERE customer_name='Test User';"
```

**Expected**: `confirmation_sent` should be `1` (true)

### Step 3: Check Application Logs

```bash
# Look for confirmation logs
tail -f logs/application.log | grep "confirmation"
```

**Expected Output**:
```
📤 Sending confirmation for booking abc-123 to Test User
✅ confirmation sent successfully for booking abc-123
```

### Step 4: Test with Missing Phone Number

Create another booking without phone number in title:
- Title: "Screen-1 - 2 guests - Test User"

**Expected**: Confirmation should be skipped, log should show:
```
⏭️  Skipping confirmation for booking xyz-789: no phone number
```

✅ **Mark Task 10.2 as complete if all checks pass**

---

## Task 10.3: Test Day-Before Reminder Endpoint

### Step 1: Create Test Booking for Tomorrow

```sql
-- Insert test booking for tomorrow
INSERT INTO bookings (
  id, theatre_name, time_slot, guests, customer_name, phone_number,
  total_amount, booking_date, show_date, show_start_time,
  confirmation_sent, reminder_day_before_sent
) VALUES (
  'test-day-before-123',
  'Screen-1',
  '15:00-16:00',
  2,
  'Day Before Test',
  '9876543210',
  2000,
  date('now', '+1 day'),
  date('now', '+1 day'),
  '15:00',
  1,
  0
);
```

### Step 2: Call Day-Before Endpoint

```bash
curl -X POST http://localhost:5000/api/reminders/day-before \
  -H "X-ROSAE-SECRET: rosae-reminder-secret-2024-change-in-production" \
  -H "Content-Type: application/json"
```

**Expected Response**:
```json
{
  "success": true,
  "type": "day_before_reminder",
  "processed": 1,
  "failed": 0,
  "duration_ms": 150,
  "timestamp": "2024-11-15T12:00:00.000Z"
}
```

### Step 3: Verify Flag Was Updated

```bash
sqlite3 your-database.db "SELECT id, reminder_day_before_sent FROM bookings WHERE id='test-day-before-123';"
```

**Expected**: `reminder_day_before_sent` should be `1`

### Step 4: Test with Invalid Secret

```bash
curl -X POST http://localhost:5000/api/reminders/day-before \
  -H "X-ROSAE-SECRET: wrong-secret" \
  -H "Content-Type: application/json"
```

**Expected Response**:
```json
{
  "error": "Unauthorized",
  "message": "Invalid reminder secret"
}
```

**Expected Status Code**: 401

✅ **Mark Task 10.3 as complete if all checks pass**

---

## Task 10.4: Test 1-Hour Reminder Endpoint

### Step 1: Create Test Booking for 1 Hour from Now

```sql
-- Calculate time 1 hour from now
-- Replace with actual time
INSERT INTO bookings (
  id, theatre_name, time_slot, guests, customer_name, phone_number,
  total_amount, booking_date, show_date, show_start_time,
  confirmation_sent, reminder_one_hour_sent
) VALUES (
  'test-one-hour-123',
  'Screen-1',
  '15:00-16:00',
  2,
  'One Hour Test',
  '9876543210',
  2000,
  date('now'),
  date('now'),
  time('now', '+60 minutes'),  -- Adjust to actual time
  1,
  0
);
```

### Step 2: Call 1-Hour Endpoint

```bash
curl -X POST http://localhost:5000/api/reminders/one-hour \
  -H "X-ROSAE-SECRET: rosae-reminder-secret-2024-change-in-production" \
  -H "Content-Type: application/json"
```

**Expected Response**:
```json
{
  "success": true,
  "type": "one_hour_reminder",
  "processed": 1,
  "failed": 0,
  "duration_ms": 120,
  "timestamp": "2024-11-15T14:00:00.000Z"
}
```

### Step 3: Verify Flag Was Updated

```bash
sqlite3 your-database.db "SELECT id, reminder_one_hour_sent FROM bookings WHERE id='test-one-hour-123';"
```

**Expected**: `reminder_one_hour_sent` should be `1`

### Step 4: Test Edge Case - Booking Created 58 Minutes Before Show

Create booking with show time 58 minutes from now. The 1-hour reminder should still be sent because it falls within the 55-65 minute window.

✅ **Mark Task 10.4 as complete if all checks pass**

---

## Task 10.5: Test 30-Minute Reminder Endpoint

### Step 1: Create Test Booking for 30 Minutes from Now

```sql
INSERT INTO bookings (
  id, theatre_name, time_slot, guests, customer_name, phone_number,
  total_amount, booking_date, show_date, show_start_time,
  confirmation_sent, reminder_half_hour_sent
) VALUES (
  'test-half-hour-123',
  'Screen-1',
  '15:00-16:00',
  2,
  'Half Hour Test',
  '9876543210',
  2000,
  date('now'),
  date('now'),
  time('now', '+30 minutes'),  -- Adjust to actual time
  1,
  0
);
```

### Step 2: Call 30-Minute Endpoint

```bash
curl -X POST http://localhost:5000/api/reminders/half-hour \
  -H "X-ROSAE-SECRET: rosae-reminder-secret-2024-change-in-production" \
  -H "Content-Type: application/json"
```

**Expected Response**:
```json
{
  "success": true,
  "type": "half_hour_reminder",
  "processed": 1,
  "failed": 0,
  "duration_ms": 110,
  "timestamp": "2024-11-15T14:30:00.000Z"
}
```

### Step 3: Verify Flag Was Updated

```bash
sqlite3 your-database.db "SELECT id, reminder_half_hour_sent FROM bookings WHERE id='test-half-hour-123';"
```

**Expected**: `reminder_half_hour_sent` should be `1`

### Step 4: Test Edge Case - Booking Created 28 Minutes Before Show

Create booking with show time 28 minutes from now. The 30-minute reminder should still be sent because it falls within the 25-35 minute window.

✅ **Mark Task 10.5 as complete if all checks pass**

---

## Task 10.6: Test Edge Cases

### Test 1: Booking Without Phone Number

```sql
INSERT INTO bookings (
  id, theatre_name, time_slot, guests, customer_name, phone_number,
  total_amount, booking_date, show_date, show_start_time,
  confirmation_sent
) VALUES (
  'test-no-phone-123',
  'Screen-1',
  '15:00-16:00',
  2,
  'No Phone Test',
  NULL,  -- No phone number
  2000,
  date('now', '+1 day'),
  date('now', '+1 day'),
  '15:00',
  0
);
```

**Test**: Call all reminder endpoints

**Expected**: Booking should be skipped in all queries (no reminders sent)

### Test 2: Booking for Past Show

```sql
INSERT INTO bookings (
  id, theatre_name, time_slot, guests, customer_name, phone_number,
  total_amount, booking_date, show_date, show_start_time,
  confirmation_sent
) VALUES (
  'test-past-show-123',
  'Screen-1',
  '15:00-16:00',
  2,
  'Past Show Test',
  '9876543210',
  2000,
  date('now', '-1 day'),  -- Yesterday
  date('now', '-1 day'),
  '15:00',
  1
);
```

**Test**: Call all reminder endpoints

**Expected**: Booking should be excluded from all queries

### Test 3: Late Booking (2 Minutes Before Show)

Create a booking via calendar sync with show time 2 minutes from now.

**Expected**:
- Confirmation sent ✅
- Day-before reminder skipped ✅
- 1-hour reminder skipped ✅
- 30-minute reminder skipped ✅

### Test 4: Same-Day Booking

Create a booking at 10 AM for 3 PM today.

**Expected**:
- Confirmation sent ✅
- Day-before reminder skipped (already past 12 PM) ✅
- 1-hour reminder sent at 2 PM ✅
- 30-minute reminder sent at 2:30 PM ✅

### Test 5: TurboDev Webhook Failure

Temporarily set wrong webhook URL:
```bash
# In .env
CONFIRMATION_WEBHOOK_URL=https://invalid-url.com/webhook
```

Create a booking.

**Expected**:
- Booking creation succeeds ✅
- Confirmation fails but doesn't break booking ✅
- Error logged ✅
- `confirmation_sent` remains `0` ✅

### Test 6: Batch Processing Continues After Failure

Create 3 bookings for tomorrow:
1. Valid booking with phone
2. Invalid webhook URL (will fail)
3. Valid booking with phone

Call day-before endpoint.

**Expected**:
- Booking 1: Reminder sent ✅
- Booking 2: Fails but doesn't stop processing ✅
- Booking 3: Reminder sent ✅
- Response shows: `processed: 2, failed: 1` ✅

✅ **Mark Task 10.6 as complete if all checks pass**

---

## Final Verification

### Check System Status

```bash
curl -X GET http://localhost:5000/api/reminders/status \
  -H "X-ROSAE-SECRET: rosae-reminder-secret-2024-change-in-production"
```

**Expected Response**:
```json
{
  "success": true,
  "timestamp": "2024-11-15T12:00:00.000Z",
  "reminder_system_status": "active",
  "statistics": {
    "total_bookings": 150,
    "confirmations_sent": 145,
    "day_before_sent": 89,
    "one_hour_sent": 92,
    "half_hour_sent": 88,
    "pending_confirmations": 5
  },
  "environment": {
    "reminder_secret_configured": true,
    "turbodev_url_configured": true,
    "confirmation_webhook_configured": true,
    "day_before_webhook_configured": true,
    "one_hour_webhook_configured": true,
    "half_hour_webhook_configured": true,
    "timezone": "Asia/Kolkata"
  }
}
```

### Clean Up Test Data

```sql
-- Remove test bookings
DELETE FROM bookings WHERE id LIKE 'test-%';
```

---

## Troubleshooting

### Issue: Reminders not being sent

**Check**:
1. Webhook URLs are correct in .env
2. Application is running
3. Database has bookings with phone numbers
4. Show times are in the future

### Issue: Flags not being updated

**Check**:
1. Webhook is returning 2xx status
2. No errors in application logs
3. Database connection is working

### Issue: Wrong reminder being sent

**Check**:
1. Time windows are calculated correctly
2. Timezone is set to Asia/Kolkata
3. System time is correct

---

## Summary Checklist

- [ ] 10.1 Database migration verified
- [ ] 10.2 Immediate confirmation tested
- [ ] 10.3 Day-before reminder tested
- [ ] 10.4 1-hour reminder tested
- [ ] 10.5 30-minute reminder tested
- [ ] 10.6 All edge cases tested

Once all tasks are complete, your reminder system is fully tested and ready for production! 🎉
