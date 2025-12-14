-- Migration: Add WhatsApp Reminder System
-- Description: Adds reminder tracking columns and show time fields for automated reminders
-- Date: 2024-11-15
-- Database: SQLite

-- ============================================================================
-- SQLite Migration - Reminder System
-- ============================================================================

-- Add reminder tracking columns to bookings table
ALTER TABLE bookings ADD COLUMN confirmation_sent INTEGER DEFAULT 0 NOT NULL;
ALTER TABLE bookings ADD COLUMN reminder_day_before_sent INTEGER DEFAULT 0 NOT NULL;
ALTER TABLE bookings ADD COLUMN reminder_one_hour_sent INTEGER DEFAULT 0 NOT NULL;
ALTER TABLE bookings ADD COLUMN reminder_half_hour_sent INTEGER DEFAULT 0 NOT NULL;
ALTER TABLE bookings ADD COLUMN booking_created_at TEXT DEFAULT (datetime('now'));

-- Add show time fields
ALTER TABLE bookings ADD COLUMN show_date TEXT;
ALTER TABLE bookings ADD COLUMN show_start_time TEXT;
ALTER TABLE bookings ADD COLUMN show_end_time TEXT;

-- Create indexes for efficient reminder queries
CREATE INDEX IF NOT EXISTS idx_bookings_show_date ON bookings(show_date);
CREATE INDEX IF NOT EXISTS idx_bookings_reminder_flags ON bookings(
  confirmation_sent, 
  reminder_day_before_sent, 
  reminder_one_hour_sent, 
  reminder_half_hour_sent
);
CREATE INDEX IF NOT EXISTS idx_bookings_phone_number ON bookings(phone_number) 
  WHERE phone_number IS NOT NULL AND phone_number != '';
CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings(booking_created_at);

-- ============================================================================
-- Data Migration: Populate show_date and show_start_time from existing data
-- ============================================================================

-- Update existing bookings to populate show_date from booking_date
UPDATE bookings 
SET show_date = booking_date
WHERE show_date IS NULL AND booking_date IS NOT NULL;

-- Update existing bookings to populate show_start_time from time_slot
-- Extract start time from time_slot (format: "HH:MM-HH:MM" or "HH:MM AM/PM - HH:MM AM/PM")
UPDATE bookings 
SET show_start_time = CASE
  -- Handle 24-hour format like "14:00-15:00"
  WHEN time_slot LIKE '%-%' AND time_slot NOT LIKE '%AM%' AND time_slot NOT LIKE '%PM%' THEN
    TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1))
  -- Handle 12-hour format like "2:00 PM - 3:00 PM"
  WHEN time_slot LIKE '%AM%' OR time_slot LIKE '%PM%' THEN
    CASE
      -- Convert 12-hour to 24-hour format
      WHEN time_slot LIKE '%AM%' THEN
        CASE
          WHEN CAST(SUBSTR(TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1)), 1, 
               INSTR(TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1)), ':') - 1) AS INTEGER) = 12 THEN
            '00:' || SUBSTR(TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1)), 
                     INSTR(TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1)), ':') + 1, 2)
          ELSE
            PRINTF('%02d', CAST(SUBSTR(TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1)), 1, 
                   INSTR(TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1)), ':') - 1) AS INTEGER)) || 
            ':' || SUBSTR(TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1)), 
                   INSTR(TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1)), ':') + 1, 2)
        END
      WHEN time_slot LIKE '%PM%' THEN
        CASE
          WHEN CAST(SUBSTR(TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1)), 1, 
               INSTR(TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1)), ':') - 1) AS INTEGER) = 12 THEN
            '12:' || SUBSTR(TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1)), 
                     INSTR(TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1)), ':') + 1, 2)
          ELSE
            PRINTF('%02d', CAST(SUBSTR(TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1)), 1, 
                   INSTR(TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1)), ':') - 1) AS INTEGER) + 12) || 
            ':' || SUBSTR(TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1)), 
                   INSTR(TRIM(SUBSTR(time_slot, 1, INSTR(time_slot, '-') - 1)), ':') + 1, 2)
        END
    END
  -- Default to 15:00 (3 PM) if format is unrecognized
  ELSE '15:00'
END
WHERE show_start_time IS NULL AND time_slot IS NOT NULL;

-- Update existing bookings to populate show_end_time from time_slot
UPDATE bookings 
SET show_end_time = CASE
  -- Handle 24-hour format like "14:00-15:00"
  WHEN time_slot LIKE '%-%' AND time_slot NOT LIKE '%AM%' AND time_slot NOT LIKE '%PM%' THEN
    TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1))
  -- Handle 12-hour format like "2:00 PM - 3:00 PM"
  WHEN time_slot LIKE '%AM%' OR time_slot LIKE '%PM%' THEN
    CASE
      -- Convert 12-hour to 24-hour format for end time
      WHEN time_slot LIKE '%AM%' AND INSTR(SUBSTR(time_slot, INSTR(time_slot, '-') + 1), 'AM') > 0 THEN
        CASE
          WHEN CAST(SUBSTR(TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1)), 1, 
               INSTR(TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1)), ':') - 1) AS INTEGER) = 12 THEN
            '00:' || SUBSTR(TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1)), 
                     INSTR(TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1)), ':') + 1, 2)
          ELSE
            PRINTF('%02d', CAST(SUBSTR(TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1)), 1, 
                   INSTR(TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1)), ':') - 1) AS INTEGER)) || 
            ':' || SUBSTR(TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1)), 
                   INSTR(TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1)), ':') + 1, 2)
        END
      WHEN INSTR(SUBSTR(time_slot, INSTR(time_slot, '-') + 1), 'PM') > 0 THEN
        CASE
          WHEN CAST(SUBSTR(TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1)), 1, 
               INSTR(TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1)), ':') - 1) AS INTEGER) = 12 THEN
            '12:' || SUBSTR(TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1)), 
                     INSTR(TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1)), ':') + 1, 2)
          ELSE
            PRINTF('%02d', CAST(SUBSTR(TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1)), 1, 
                   INSTR(TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1)), ':') - 1) AS INTEGER) + 12) || 
            ':' || SUBSTR(TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1)), 
                   INSTR(TRIM(SUBSTR(time_slot, INSTR(time_slot, '-') + 1)), ':') + 1, 2)
        END
    END
  -- Default to 16:00 (4 PM) if format is unrecognized
  ELSE '16:00'
END
WHERE show_end_time IS NULL AND time_slot IS NOT NULL;

-- ============================================================================
-- Verification Queries (for manual testing)
-- ============================================================================

-- Check that all columns were added
-- PRAGMA table_info(bookings);

-- Check that indexes were created
-- SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='bookings';

-- Verify data migration worked
-- SELECT id, booking_date, time_slot, show_date, show_start_time, show_end_time 
-- FROM bookings LIMIT 10;
