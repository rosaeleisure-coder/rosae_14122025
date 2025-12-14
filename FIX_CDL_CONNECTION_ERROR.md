# Fix CDL Connection Error - "Failed to load CDL data"

## Problem

When you open a CDL link, you see:
```
Connection Error
Unable to load the page. Please check your connection and try again.
Failed to load CDL data
```

## Root Cause

Your database is missing required columns in the `cdl_links` table. The application code expects these columns to exist:
- `booking_date` - Stores the booking date for display
- `created_by` - Tracks which staff member created the link

When the database query runs, it fails because these columns don't exist, causing the "Failed to load CDL data" error.

## Solution

### Step 1: Verify the Problem (Optional)

Run this diagnostic script to see which columns are missing:

```bash
node check-cdl-columns.js
```

This will show you exactly which columns are missing from your `cdl_links` table.

### Step 2: Run the Migration (Required)

Run this command to add the missing columns:

```bash
node run-cdl-fix-migration.js
```

This migration will:
- ✅ Add `booking_date` column to `cdl_links` table
- ✅ Add `created_by` column to `cdl_links` table  
- ✅ Populate existing records with data from the `bookings` table
- ✅ Create indexes for better performance
- ✅ Verify everything is working

### Step 3: Restart Your Server

After the migration completes successfully:

```bash
# Stop the server (Ctrl+C)
# Then restart it
npm run dev
```

### Step 4: Test the CDL Link

1. Open the CDL link in your browser again
2. The page should now load successfully ✅
3. You should see the booking details and available items

## Why This Happens

This error occurs because:

1. **Schema Mismatch**: Your code (in `shared/cdl-schema.ts`) defines the `cdlLinks` table with `bookingDate` and `createdBy` columns
2. **Database Out of Sync**: Your production database doesn't have these columns yet
3. **Query Failure**: When Drizzle ORM tries to query the table, it expects all schema columns to exist in the database
4. **Error Thrown**: The query fails, triggering the catch block that returns "Failed to load CDL data"

## Expected Migration Output

When you run the migration, you should see:

```
═══════════════════════════════════════════
  CDL Links Table - Missing Columns Fix
═══════════════════════════════════════════

Step 1: Checking current table structure...
Found X columns in cdl_links table:
  - id (text)
  - token (text)
  - booking_id (text)
  ...

Step 2: Adding booking_date column...
✓ Column 'booking_date' added successfully

Step 3: Adding created_by column...
✓ Column 'created_by' added successfully

Step 4: Populating booking_date from bookings table...
✓ Updated X CDL link records with booking dates

Step 5: Creating indexes...
✓ Index on booking_date created
✓ Index on created_by created

═══════════════════════════════════════════
✅ MIGRATION COMPLETED SUCCESSFULLY
═══════════════════════════════════════════
```

## Troubleshooting

### If the CDL link still doesn't load after migration:

1. **Check migration success**: Make sure you saw the success message
2. **Verify columns exist**: Run `node check-cdl-columns.js` to confirm
3. **Restart server**: Ensure you stopped and restarted the server
4. **Check server logs**: Look in the terminal for any error messages
5. **Check browser console**: Open DevTools (F12) and look for errors

### If the migration fails:

1. **Check DATABASE_URL**: Verify it's correct in your `.env` file
2. **Check database connection**: Make sure your database is running and accessible
3. **Check permissions**: Ensure your database user can ALTER tables
4. **Check PostgreSQL**: This migration is for PostgreSQL only

### Common Error Messages:

**"column already exists"**
- This is fine! The migration uses `IF NOT EXISTS` so it's safe to run multiple times

**"relation cdl_links does not exist"**
- Your database doesn't have the CDL tables at all
- You need to run the full database setup first

**"permission denied"**
- Your database user doesn't have permission to ALTER tables
- Contact your database administrator

## Quick Command Reference

```bash
# 1. Check what columns are missing (optional)
node check-cdl-columns.js

# 2. Run the migration to fix the issue
node run-cdl-fix-migration.js

# 3. Restart the server
npm run dev
```

## What Gets Fixed

After running the migration:

✅ CDL links will load without errors  
✅ Booking dates will display correctly  
✅ You can create new CDL links without errors  
✅ Customer Orders page will show booking dates  
✅ All CDL functionality will work properly  

---

**Need help?** If you're still seeing errors after following these steps, check the server logs for specific error messages.
