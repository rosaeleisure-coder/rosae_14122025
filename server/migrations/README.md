# Database Migrations

This directory contains SQL migration scripts for the Rosae Theatre Management System.

## Migration Files

### 001_add_calendar_watch_tables.sql (PostgreSQL)
Adds tables and columns for real-time Google Calendar synchronization:
- `calendar_watch_channels` - Stores watch channel metadata
- `calendar_sync_logs` - Audit trail for sync operations
- Adds `google_event_id` column to `bookings` table
- Creates necessary indexes for performance

### 001_add_calendar_watch_tables_sqlite.sql (SQLite)
SQLite version of the above migration with SQLite-specific syntax.

## Running Migrations

### PostgreSQL

For PostgreSQL deployments, run migrations manually:

```bash
# Connect to your PostgreSQL database
psql $DATABASE_URL

# Run the migration
\i server/migrations/001_add_calendar_watch_tables.sql
```

Or use a migration tool like `node-pg-migrate` or `db-migrate`.

### SQLite

For SQLite (development), migrations are automatically applied on server startup via `initializeDatabase()` in `server/db.ts`.

The initialization code:
1. Checks if tables exist
2. Adds missing columns
3. Creates indexes
4. Logs any errors

## Verification

After running migrations, verify the schema:

### PostgreSQL
```sql
-- Check tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('calendar_watch_channels', 'calendar_sync_logs');

-- Check bookings has google_event_id
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'bookings' AND column_name = 'google_event_id';

-- Check indexes
SELECT indexname FROM pg_indexes 
WHERE tablename IN ('calendar_watch_channels', 'calendar_sync_logs', 'bookings');
```

### SQLite
```sql
-- Check tables exist
SELECT name FROM sqlite_master WHERE type='table' 
AND name IN ('calendar_watch_channels', 'calendar_sync_logs');

-- Check bookings schema
PRAGMA table_info(bookings);

-- Check indexes
SELECT name FROM sqlite_master WHERE type='index';
```

## Rollback

If you need to rollback the migration:

### PostgreSQL
```sql
-- Drop new tables
DROP TABLE IF EXISTS calendar_sync_logs CASCADE;
DROP TABLE IF EXISTS calendar_watch_channels CASCADE;

-- Remove column from bookings
ALTER TABLE bookings DROP COLUMN IF EXISTS google_event_id;

-- Drop indexes
DROP INDEX IF EXISTS idx_bookings_google_event_id;
DROP INDEX IF EXISTS idx_bookings_phone_date_slot;
```

### SQLite
```sql
-- SQLite doesn't support DROP COLUMN, so you would need to:
-- 1. Create new bookings table without google_event_id
-- 2. Copy data from old table
-- 3. Drop old table
-- 4. Rename new table

-- For new tables, simply drop them:
DROP TABLE IF EXISTS calendar_sync_logs;
DROP TABLE IF EXISTS calendar_watch_channels;
```

## Notes

- Always backup your database before running migrations
- Test migrations in a development environment first
- The `google_event_id` column is nullable to support existing bookings
- Indexes are created to optimize lookup performance for real-time sync
- The `calendar_watch_channels` table should only have one active channel at a time
