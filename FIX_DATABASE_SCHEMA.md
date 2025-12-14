# Fix Database Schema Issues

## Problem
Your PostgreSQL database is missing several columns that the application expects, causing these errors:
- `column "cdl_link_id" does not exist` in bookings table
- `column "related_type" does not exist` in notifications table  
- `value "1735200000000" is out of range for type integer` in google_tokens table

## Solution
Run the migration script to add the missing columns and fix data types.

## Steps

### 1. Stop your development server
Press `Ctrl+C` in the terminal where the server is running.

### 2. Run the migration
```cmd
node run-migration.js
```

### 3. Restart your development server
```cmd
npm run dev
```

## What the migration does

1. **Adds missing columns to `bookings` table:**
   - `cdl_link_id` - For Custom Dynamic Link feature
   - `cdl_completed` - Tracks if customer completed feedback
   - `cdl_submission_id` - Stores submission ID
   - `is_locked` - Prevents calendar sync overwrites

2. **Adds missing columns to `notifications` table:**
   - `related_type` - Type of related entity
   - `related_id` - ID of related entity

3. **Fixes `google_tokens` table:**
   - Changes `expiry_date` from `integer` to `bigint` to support large timestamp values

## Verification

After running the migration and restarting the server, you should no longer see these errors:
- ✅ No more "column does not exist" errors
- ✅ No more "value out of range for type integer" errors
- ✅ Application should load without database errors

## Troubleshooting

If the migration fails:
1. Check that your `DATABASE_URL` environment variable is set correctly in `.env`
2. Ensure you have network connectivity to your PostgreSQL database
3. Verify you have permission to alter tables in the database

If you see "relation does not exist" errors for other tables, you may need to run the initial schema setup first.
