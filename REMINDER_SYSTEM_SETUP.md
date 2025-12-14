# WhatsApp Reminder System - Setup Guide

## Overview

This guide will help you set up the automated WhatsApp reminder system for Rosae bookings. The system sends:
1. **Immediate confirmation** when a booking is created
2. **Day-before reminder** at 12:00 PM for tomorrow's bookings
3. **1-hour reminder** for shows starting in 55-65 minutes
4. **30-minute reminder** for shows starting in 25-35 minutes

## Prerequisites

- Node.js application running
- SQLite database (or PostgreSQL)
- TurboDev webhook configured
- Google Cloud Platform account (for Cloud Scheduler)

## Step 1: Database Migration

Run the migration to add reminder tracking fields to your bookings table.

### For SQLite (Development/Production):

```bash
# Using sqlite3 CLI
sqlite3 your-database.db < server/migrations/003_add_reminder_system.sql

# OR using Node.js
node -e "const sqlite3 = require('sqlite3'); const db = new sqlite3.Database('./your-database.db'); const fs = require('fs'); const sql = fs.readFileSync('./server/migrations/003_add_reminder_system.sql', 'utf8'); db.exec(sql, (err) => { if (err) console.error(err); else console.log('Migration complete'); db.close(); });"
```

### Verify Migration:

```bash
# Check that new columns exist
sqlite3 your-database.db "PRAGMA table_info(bookings);"

# Should see these new columns:
# - confirmation_sent
# - reminder_day_before_sent
# - reminder_one_hour_sent
# - reminder_half_hour_sent
# - booking_created_at
# - show_date
# - show_start_time
# - show_end_time
```

## Step 2: Environment Configuration

Add the following to your `.env` file:

```env
# Reminder System Configuration
REMINDER_SECRET=your-secure-secret-here-change-this

# Individual webhook URLs for each reminder type
CONFIRMATION_WEBHOOK_URL=https://rosa-prodd.onrender.com/api/webhooks/confirmation
DAY_BEFORE_WEBHOOK_URL=https://rosa-prodd.onrender.com/api/webhooks/day-before
ONE_HOUR_WEBHOOK_URL=https://rosa-prodd.onrender.com/api/webhooks/one-hour
HALF_HOUR_WEBHOOK_URL=https://rosa-prodd.onrender.com/api/webhooks/half-hour

# Fallback URL (optional - used if individual URLs not set)
TURBODEV_API_URL=https://rosa-prodd.onrender.com/api/webhooks/booking
```

**Important**: 
- Change `REMINDER_SECRET` to a strong, unique value for production!
- Update each webhook URL to point to your actual TurboDev endpoints
- Each reminder type can have its own webhook URL for better tracking and customization

Generate a secure secret:
```bash
# On Linux/Mac
openssl rand -hex 32

# On Windows PowerShell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
```

### Webhook URL Configuration

The system supports individual webhook URLs for each reminder type:

1. **CONFIRMATION_WEBHOOK_URL** - Used for immediate booking confirmations
2. **DAY_BEFORE_WEBHOOK_URL** - Used for day-before reminders
3. **ONE_HOUR_WEBHOOK_URL** - Used for 1-hour reminders
4. **HALF_HOUR_WEBHOOK_URL** - Used for 30-minute reminders

**Benefits of separate webhooks**:
- Better tracking and analytics per reminder type
- Different message templates per type
- Separate rate limiting per type
- Easier debugging and monitoring

**Fallback behavior**:
- If a specific webhook URL is not set, the system falls back to `TURBODEV_API_URL`
- If `TURBODEV_API_URL` is also not set, uses default URL

## Step 3: Restart Your Application

```bash
# Stop your current server
# Then restart
npm run dev
# OR for production
npm start
```

Verify the routes are registered by checking the console output:
```
✅ Reminder routes registered
```

## Step 4: Test the Endpoints Locally

### Test Day-Before Reminders:

```bash
curl -X POST http://localhost:5000/api/reminders/day-before \
  -H "X-ROSAE-SECRET: your-secret-here" \
  -H "Content-Type: application/json"
```

Expected response:
```json
{
  "success": true,
  "type": "day_before_reminder",
  "processed": 0,
  "failed": 0,
  "duration_ms": 123,
  "timestamp": "2024-11-15T12:00:00.000Z"
}
```

### Test 1-Hour Reminders:

```bash
curl -X POST http://localhost:5000/api/reminders/one-hour \
  -H "X-ROSAE-SECRET: your-secret-here" \
  -H "Content-Type: application/json"
```

### Test 30-Minute Reminders:

```bash
curl -X POST http://localhost:5000/api/reminders/half-hour \
  -H "X-ROSAE-SECRET: your-secret-here" \
  -H "Content-Type: application/json"
```

### Test System Status:

```bash
curl -X GET http://localhost:5000/api/reminders/status \
  -H "X-ROSAE-SECRET: your-secret-here"
```

Expected response:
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
    "timezone": "Asia/Kolkata"
  }
}
```

### Test with Invalid Secret (Should Return 401):

```bash
curl -X POST http://localhost:5000/api/reminders/day-before \
  -H "X-ROSAE-SECRET: wrong-secret" \
  -H "Content-Type: application/json"
```

Expected response:
```json
{
  "error": "Unauthorized",
  "message": "Invalid reminder secret"
}
```

## Step 5: Set Up Google Cloud Scheduler

### Prerequisites:
- Google Cloud Platform account
- Project with Cloud Scheduler API enabled
- Billing enabled (Cloud Scheduler requires billing)

### Enable Cloud Scheduler API:

```bash
gcloud services enable cloudscheduler.googleapis.com
```

### Create Day-Before Reminder Job:

```bash
gcloud scheduler jobs create http rosae-day-before-reminders \
  --schedule="0 12 * * *" \
  --time-zone="Asia/Kolkata" \
  --uri="https://your-domain.com/api/reminders/day-before" \
  --http-method=POST \
  --headers="X-ROSAE-SECRET=your-secret-here,Content-Type=application/json" \
  --description="Send day-before reminders for tomorrow's bookings"
```

### Create 1-Hour Reminder Job:

```bash
gcloud scheduler jobs create http rosae-one-hour-reminders \
  --schedule="*/5 * * * *" \
  --time-zone="Asia/Kolkata" \
  --uri="https://your-domain.com/api/reminders/one-hour" \
  --http-method=POST \
  --headers="X-ROSAE-SECRET=your-secret-here,Content-Type=application/json" \
  --description="Send 1-hour before reminders"
```

### Create 30-Minute Reminder Job:

```bash
gcloud scheduler jobs create http rosae-half-hour-reminders \
  --schedule="*/5 * * * *" \
  --time-zone="Asia/Kolkata" \
  --uri="https://your-domain.com/api/reminders/half-hour" \
  --http-method=POST \
  --headers="X-ROSAE-SECRET=your-secret-here,Content-Type=application/json" \
  --description="Send 30-minute before reminders"
```

### Verify Jobs Were Created:

```bash
gcloud scheduler jobs list
```

### Test a Job Manually:

```bash
gcloud scheduler jobs run rosae-day-before-reminders
```

## Message Templates

### Confirmation Message:
```
Hi {customer_name}, your booking at {theatre_name} is confirmed for {date} at {time}. Total: ₹{amount}. Thank you! - Rosae
```

### Day-Before Reminder:
```
Hi {customer_name}, this is a reminder that your show at {theatre_name} is booked for tomorrow at {time}. Please arrive 10 minutes early. - Rosae
```

### 1-Hour Reminder:
```
Reminder: Your show at {theatre_name} starts in about 1 hour at {time}. See you soon! - Rosae
```

### 30-Minute Reminder:
```
Reminder: Your show at {theatre_name} starts in about 30 minutes at {time}. We're excited to host you! - Rosae
```

## Monitoring

### Check Logs:

```bash
# View Cloud Scheduler job logs
gcloud logging read "resource.type=cloud_scheduler_job" --limit=50

# View application logs
# (depends on your hosting platform)
```

### Monitor Statistics:

```bash
# Check reminder statistics
curl -X GET https://your-domain.com/api/reminders/status \
  -H "X-ROSAE-SECRET: your-secret-here"
```

### Key Metrics to Track:
- Reminders sent per day
- Failure rate
- Average processing time
- Bookings without phone numbers

## Troubleshooting

### Issue: Reminders not being sent

**Check:**
1. Cloud Scheduler jobs are running: `gcloud scheduler jobs list`
2. REMINDER_SECRET matches in .env and Cloud Scheduler
3. Application is running and accessible
4. Check application logs for errors

### Issue: 401 Unauthorized errors

**Solution:**
- Verify REMINDER_SECRET in .env matches Cloud Scheduler headers
- Check that REMINDER_SECRET is set in environment

### Issue: Bookings not receiving reminders

**Check:**
1. Booking has a phone number
2. show_date and show_start_time are populated
3. Reminder flags are not already set to true
4. Show time is in the future

**Query to check:**
```sql
SELECT id, customer_name, phone_number, show_date, show_start_time,
       confirmation_sent, reminder_day_before_sent, 
       reminder_one_hour_sent, reminder_half_hour_sent
FROM bookings
WHERE phone_number IS NOT NULL
ORDER BY show_date DESC
LIMIT 10;
```

### Issue: TurboDev webhook failing

**Check:**
1. TURBODEV_API_URL is correct in .env
2. TurboDev service is accessible
3. Check TurboDev logs for errors

## Edge Cases Handled

| Scenario | Behavior |
|----------|----------|
| Booking created yesterday for tomorrow | All reminders sent ✅ |
| Booking created today at 10 AM for 3 PM | Day-before skipped, hour & half-hour sent ✅ |
| Booking created at 2:02 PM for 3 PM | Day-before & hour skipped, half-hour sent ✅ |
| Booking created at 2:58 PM for 3 PM | Only confirmation sent ✅ |
| Booking without phone number | All reminders skipped ✅ |
| Past show | Excluded from all queries ✅ |

## Security Best Practices

1. **Use a strong REMINDER_SECRET**: Generate with `openssl rand -hex 32`
2. **Use HTTPS**: Ensure your domain uses HTTPS
3. **Rotate secrets periodically**: Update REMINDER_SECRET every 90 days
4. **Monitor unauthorized attempts**: Check logs for 401 errors
5. **Limit access**: Only Cloud Scheduler should call these endpoints

## Performance Optimization

- **Rate limiting**: 100ms delay between webhook calls
- **Timeout**: 10-second timeout for webhook calls
- **Batch processing**: Processes all eligible bookings in one run
- **Indexes**: Database indexes on show_date, reminder flags, phone_number

## Next Steps

1. ✅ Run database migration
2. ✅ Configure environment variables
3. ✅ Test endpoints locally
4. ✅ Set up Cloud Scheduler jobs
5. ✅ Monitor first few runs
6. ✅ Adjust message templates if needed

## Support

For issues or questions:
- Check application logs
- Review Cloud Scheduler logs
- Test endpoints manually with cURL
- Verify database schema and data

---

**System is now ready for production use!** 🎉
