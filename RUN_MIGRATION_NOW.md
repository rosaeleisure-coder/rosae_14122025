# 🚨 Run Migration Now - PostgreSQL

## Error Detected

Your application is trying to use the new reminder columns, but they don't exist in the database yet. You need to run the migration.

## Quick Fix (Choose One Method)

### Method 1: Using Node.js Script (Recommended)

```bash
node run-reminder-migration.js
```

This will:
- ✅ Add all new columns
- ✅ Create indexes
- ✅ Migrate existing data
- ✅ Verify everything worked

### Method 2: Using psql Command Line

```bash
psql $DATABASE_URL -f server/migrations/003_add_reminder_system_postgres.sql
```

### Method 3: Manual SQL Execution

1. Connect to your PostgreSQL database
2. Copy and paste the contents of `server/migrations/003_add_reminder_system_postgres.sql`
3. Execute the SQL

## After Running Migration

1. **Restart your application**:
   ```bash
   # Stop the current server (Ctrl+C)
   # Then restart
   npm run dev
   ```

2. **Verify it worked**:
   ```bash
   # Check if columns exist
   psql $DATABASE_URL -c "SELECT column_name FROM information_schema.columns WHERE table_name = 'bookings' AND column_name LIKE '%reminder%' OR column_name LIKE '%confirmation%';"
   ```

   Expected output:
   ```
   confirmation_sent
   reminder_day_before_sent
   reminder_one_hour_sent
   reminder_half_hour_sent
   ```

3. **Test the application**:
   - Refresh your browser
   - The errors should be gone
   - Bookings page should load correctly

## What the Migration Does

### Adds 8 New Columns:
1. `confirmation_sent` - Tracks if confirmation was sent
2. `reminder_day_before_sent` - Tracks if day-before reminder was sent
3. `reminder_one_hour_sent` - Tracks if 1-hour reminder was sent
4. `reminder_half_hour_sent` - Tracks if 30-minute reminder was sent
5. `booking_created_at` - When booking was created
6. `show_date` - Date of the show (extracted from booking_date)
7. `show_start_time` - Start time (extracted from time_slot)
8. `show_end_time` - End time (extracted from time_slot)

### Creates 4 Indexes:
- `idx_bookings_show_date` - For date queries
- `idx_bookings_reminder_flags` - For reminder queries
- `idx_bookings_phone_number` - For phone lookups
- `idx_bookings_created_at` - For time-based queries

### Migrates Existing Data:
- Populates `show_date` from `booking_date`
- Populates `show_start_time` from `time_slot`
- Populates `show_end_time` from `time_slot`

## Troubleshooting

### Error: "DATABASE_URL not found"

Add to your `.env` file:
```env
DATABASE_URL=postgresql://username:password@host:port/database
```

### Error: "permission denied"

Your database user needs CREATE permission. Run as superuser or grant permissions:
```sql
GRANT CREATE ON DATABASE your_database TO your_user;
```

### Error: "column already exists"

The migration is idempotent (safe to run multiple times). If columns exist, it will skip them.

### Still seeing errors after migration?

1. Make sure you restarted the application
2. Clear your browser cache
3. Check the application logs for other errors

## Quick Verification

After running migration and restarting:

```bash
# Test the status endpoint
curl -X GET http://localhost:5000/api/reminders/status \
  -H "X-ROSAE-SECRET: rosae-reminder-secret-2024-change-in-production"
```

Expected response:
```json
{
  "success": true,
  "reminder_system_status": "active",
  "statistics": {
    "total_bookings": 150,
    "confirmations_sent": 0,
    "day_before_sent": 0,
    "one_hour_sent": 0,
    "half_hour_sent": 0
  }
}
```

---

## 🚀 Run the migration now to fix the errors!

```bash
node run-reminder-migration.js
```
