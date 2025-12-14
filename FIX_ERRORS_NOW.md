# 🔧 Fix Database Errors - Action Required

## Problem

Your application is showing errors because the reminder system columns don't exist in your PostgreSQL database yet:

```
PostgresError: column "confirmation_sent" does not exist
```

## Solution

You need to run the database migration to add the new columns.

## Step-by-Step Fix

### Step 1: Stop Your Application

Press `Ctrl+C` in your terminal to stop the running server.

### Step 2: Run the Migration

Choose one of these methods:

#### Option A: Using Node.js Script (Easiest)

```bash
node run-reminder-migration.js
```

#### Option B: Using psql

```bash
psql $DATABASE_URL -f server/migrations/003_add_reminder_system_postgres.sql
```

#### Option C: Using Environment Variable

```bash
psql postgresql://your-connection-string -f server/migrations/003_add_reminder_system_postgres.sql
```

### Step 3: Restart Your Application

```bash
npm run dev
```

### Step 4: Verify It Worked

Refresh your browser. The errors should be gone and the application should work normally.

## What Gets Added

The migration adds these columns to your `bookings` table:

| Column | Type | Purpose |
|--------|------|---------|
| `confirmation_sent` | BOOLEAN | Tracks if confirmation was sent |
| `reminder_day_before_sent` | BOOLEAN | Tracks if day-before reminder was sent |
| `reminder_one_hour_sent` | BOOLEAN | Tracks if 1-hour reminder was sent |
| `reminder_half_hour_sent` | BOOLEAN | Tracks if 30-minute reminder was sent |
| `booking_created_at` | TIMESTAMPTZ | When booking was created |
| `show_date` | DATE | Date of the show |
| `show_start_time` | TIME | Start time of the show |
| `show_end_time` | TIME | End time of the show |

## Expected Output

When you run the migration, you should see:

```
🔄 Starting reminder system migration...
📊 Database: your-database
📄 Reading migration file: ...
🚀 Executing migration...
✅ Migration completed successfully!

🔍 Verifying new columns...
📋 New columns added:
   ✓ booking_created_at (timestamp with time zone)
   ✓ confirmation_sent (boolean)
   ✓ reminder_day_before_sent (boolean)
   ✓ reminder_half_hour_sent (boolean)
   ✓ reminder_one_hour_sent (boolean)
   ✓ show_date (date)
   ✓ show_end_time (time without time zone)
   ✓ show_start_time (time without time zone)

🔍 Verifying indexes...
📋 Indexes created:
   ✓ idx_bookings_created_at
   ✓ idx_bookings_phone_number
   ✓ idx_bookings_reminder_flags
   ✓ idx_bookings_show_date

✅ All verification checks passed!
🎉 Reminder system migration complete!
```

## Troubleshooting

### "Cannot find module 'postgres'"

Install the postgres package:
```bash
npm install postgres
```

### "DATABASE_URL not found"

Make sure your `.env` file has:
```env
DATABASE_URL=postgresql://username:password@host:port/database
```

### "Permission denied"

Your database user needs CREATE permission. Contact your database administrator or use a superuser account.

### Still seeing errors?

1. Make sure the migration completed successfully
2. Restart your application
3. Clear your browser cache
4. Check the console for any other errors

## Quick Test

After fixing, test the reminder system:

```bash
curl -X GET http://localhost:5000/api/reminders/status \
  -H "X-ROSAE-SECRET: rosae-reminder-secret-2024-change-in-production"
```

Should return:
```json
{
  "success": true,
  "reminder_system_status": "active"
}
```

---

## 🚀 Run This Now:

```bash
# Stop your server (Ctrl+C)
# Run migration
node run-reminder-migration.js
# Restart server
npm run dev
```

That's it! Your application will be fixed and the reminder system will be ready to use.
