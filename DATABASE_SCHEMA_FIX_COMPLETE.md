# Complete Database Schema Fix Guide

## Overview
Your application has PostgreSQL schema issues causing multiple errors. This guide provides a complete fix.

## Errors You're Seeing

### 1. Integer Overflow Error
```
Error setting Google token: PostgresError: value "1735200000000" is out of range for type integer
```
**Cause:** The `google_tokens.expiry_date` column is defined as `integer` (max ~2.1 billion) but needs to store millisecond timestamps (much larger values).

### 2. Missing Column Errors
```
Error fetching daily revenue: PostgresError: column "cdl_link_id" does not exist
Error fetching bookings: PostgresError: column bookings.cdl_link_id does not exist
Error listing notifications: PostgresError: column "related_type" does not exist
```
**Cause:** Your PostgreSQL database schema is missing columns that exist in the application code.

## Quick Fix (Recommended)

### Step 1: Stop the Server
Press `Ctrl+C` in your terminal to stop the development server.

### Step 2: Run the Migration
```cmd
node run-migration.js
```

You should see output like:
```
🔄 Connecting to PostgreSQL database...
📝 Running migration: 002_fix_schema_issues.sql
---
---
✅ Migration completed successfully!

Fixed issues:
  ✓ Added cdl_link_id, cdl_completed, cdl_submission_id, is_locked to bookings table
  ✓ Added related_type, related_id to notifications table
  ✓ Fixed google_tokens.expiry_date type from integer to bigint
```

### Step 3: Restart the Server
```cmd
npm run dev
```

### Step 4: Verify
Open your application in the browser. You should no longer see database errors in the console.

## Manual Fix (Alternative)

If the migration script doesn't work, you can run the SQL directly:

### Connect to your PostgreSQL database
```cmd
psql postgresql://postgres:your_password@localhost:5432/rosae_db
```

### Run these SQL commands
```sql
-- Add missing columns to bookings
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cdl_link_id TEXT;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cdl_completed BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cdl_submission_id TEXT;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT false;

-- Add missing columns to notifications
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS related_type TEXT;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS related_id TEXT;

-- Fix google_tokens expiry_date type
ALTER TABLE google_tokens ALTER COLUMN expiry_date TYPE BIGINT;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_bookings_cdl_link_id ON bookings(cdl_link_id);
CREATE INDEX IF NOT EXISTS idx_notifications_related ON notifications(related_type, related_id);
```

## What Each Fix Does

### 1. CDL (Custom Dynamic Link) Columns
These columns support the customer feedback collection feature:
- `cdl_link_id`: Links booking to a custom feedback form
- `cdl_completed`: Tracks if customer submitted feedback
- `cdl_submission_id`: Stores the submission ID
- `is_locked`: Prevents calendar sync from overwriting manual edits

### 2. Notification Relationship Columns
These columns allow notifications to reference related entities:
- `related_type`: Type of entity (e.g., 'booking', 'leave', 'refund')
- `related_id`: ID of the related entity

### 3. Google Tokens Expiry Fix
Changes the data type to support large timestamp values:
- Old: `integer` (max ~2.1 billion)
- New: `bigint` (max ~9.2 quintillion)

## Verification Checklist

After applying the fix, verify these work without errors:

- [ ] Dashboard loads without errors
- [ ] Bookings page displays correctly
- [ ] Analytics charts load
- [ ] Notifications display
- [ ] No "column does not exist" errors in console
- [ ] No "value out of range" errors in console

## Common Issues

### Issue: "relation does not exist"
**Solution:** Your database might be missing tables entirely. You may need to run the initial schema setup first.

### Issue: "permission denied"
**Solution:** Ensure your database user has ALTER TABLE permissions.

### Issue: Migration script fails to connect
**Solution:** 
1. Check your `.env` file has the correct `DATABASE_URL`
2. Verify the database is running
3. Test connection: `psql $DATABASE_URL`

## Need Help?

If you encounter issues:
1. Check the full error message in the console
2. Verify your `DATABASE_URL` is correct
3. Ensure PostgreSQL is running
4. Check database user permissions

## Files Created

- `server/migrations/002_fix_schema_issues.sql` - The migration SQL
- `run-migration.js` - Script to run the migration
- `FIX_DATABASE_SCHEMA.md` - Quick reference guide
- `DATABASE_SCHEMA_FIX_COMPLETE.md` - This comprehensive guide
