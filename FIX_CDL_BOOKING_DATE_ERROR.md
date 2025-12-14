# Fix CDL Link Creation Errors

## Problems You're Experiencing

You're getting these errors when creating CDL links:

1. `Error 500: {"error":"Failed to create CDL link","details":"column \"booking_date\" does not exist"}`
2. `Error 500: {"error":"Failed to create CDL link","details":"column \"created_by\" does not exist"}`

## Root Cause

Your production database is missing two columns in the `cdl_links` table:
- `booking_date` - Stores the booking date for display and filtering
- `created_by` - Tracks which staff member created the CDL link

## Solution - Run This One Command

Open your terminal and run:

```bash
node run-cdl-fix-migration.js
```

This script will:
- ✅ Add the `booking_date` column to the `cdl_links` table
- ✅ Add the `created_by` column to the `cdl_links` table
- ✅ Populate existing CDL links with booking dates from the `bookings` table
- ✅ Create indexes for better performance
- ✅ Verify the migration was successful

## After Running the Migration

### Step 1: Restart Your Server

```bash
# Stop the server (Ctrl+C if running)
# Then start it again
npm run dev
```

### Step 2: Test CDL Link Creation

1. Go to your Bookings page
2. Find a booking without a CDL link
3. Click "Create CDL Link"
4. Enter the points allocation (e.g., Cake: 1000, Theme: 1500, Decoration: 500)
5. The link should now be created successfully ✅

## What This Migration Does

The migration adds two missing columns to the `cdl_links` table:

1. **booking_date** - Automatically synced from the bookings table when creating a CDL link
   - Used for displaying booking dates in the Customer Orders page
   - Enables filtering and sorting CDL links by date
   - Better tracking and reporting

2. **created_by** - Stores the user ID of the staff member who created the link
   - Audit trail for who created each CDL link
   - Useful for tracking staff activity

## Expected Output

After running the migration, you should see:

```
═══════════════════════════════════════════
✅ MIGRATION COMPLETED SUCCESSFULLY
═══════════════════════════════════════════

The following columns have been added to cdl_links:
  ✓ booking_date - Synced from bookings table
  ✓ created_by - Tracks who created the link

You can now:
  1. Restart your server
  2. Create CDL links without errors
  3. View booking dates in Customer Orders page
```

## Troubleshooting

### If you still get errors after running the migration:

1. **Check the migration ran successfully** - Look for the success message above
2. **Verify columns exist** - Run this SQL query:
   ```sql
   SELECT column_name FROM information_schema.columns 
   WHERE table_name = 'cdl_links' 
   AND column_name IN ('booking_date', 'created_by');
   ```
3. **Restart the server** - Make sure you stopped and restarted after the migration
4. **Check server logs** - Look for any other database errors

### If the migration script fails:

1. Check your `.env` file has the correct `DATABASE_URL`
2. Verify your database is accessible
3. Ensure you have permission to ALTER tables
4. Check if you're using PostgreSQL (this migration is for PostgreSQL only)

---

## Quick Command Reference

```bash
# Run the migration
node run-cdl-fix-migration.js

# Restart server
npm run dev
```
