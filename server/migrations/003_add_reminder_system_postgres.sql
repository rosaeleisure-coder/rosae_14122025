-- Migration: Add WhatsApp Reminder System (PostgreSQL)
-- Description: Adds reminder tracking columns and show time fields for automated reminders
-- Date: 2024-11-15
-- Database: PostgreSQL

-- ============================================================================
-- PostgreSQL Migration - Reminder System
-- ============================================================================

-- Add reminder tracking columns to bookings table
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS confirmation_sent BOOLEAN DEFAULT FALSE NOT NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS reminder_day_before_sent BOOLEAN DEFAULT FALSE NOT NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS reminder_one_hour_sent BOOLEAN DEFAULT FALSE NOT NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS reminder_half_hour_sent BOOLEAN DEFAULT FALSE NOT NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS booking_created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL;

-- Add show time fields
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS show_date DATE;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS show_start_time TIME;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS show_end_time TIME;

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
SET show_date = booking_date::DATE
WHERE show_date IS NULL AND booking_date IS NOT NULL;

-- Update existing bookings to populate show_start_time from time_slot
-- Extract start time from time_slot (format: "HH:MM-HH:MM" or "HH:MM AM/PM - HH:MM AM/PM")
UPDATE bookings 
SET show_start_time = CASE
  -- Handle 24-hour format like "14:00-15:00"
  WHEN time_slot LIKE '%-%' AND time_slot NOT LIKE '%AM%' AND time_slot NOT LIKE '%PM%' THEN
    TRIM(SPLIT_PART(time_slot, '-', 1))::TIME
  -- Handle 12-hour format like "2:00 PM - 3:00 PM"
  WHEN time_slot LIKE '%AM%' OR time_slot LIKE '%PM%' THEN
    TO_TIMESTAMP(TRIM(SPLIT_PART(time_slot, '-', 1)), 'HH12:MI AM')::TIME
  -- Default to 15:00 (3 PM) if format is unrecognized
  ELSE '15:00'::TIME
END
WHERE show_start_time IS NULL AND time_slot IS NOT NULL;

-- Update existing bookings to populate show_end_time from time_slot
UPDATE bookings 
SET show_end_time = CASE
  -- Handle 24-hour format like "14:00-15:00"
  WHEN time_slot LIKE '%-%' AND time_slot NOT LIKE '%AM%' AND time_slot NOT LIKE '%PM%' THEN
    TRIM(SPLIT_PART(time_slot, '-', 2))::TIME
  -- Handle 12-hour format like "2:00 PM - 3:00 PM"
  WHEN time_slot LIKE '%AM%' OR time_slot LIKE '%PM%' THEN
    TO_TIMESTAMP(TRIM(SPLIT_PART(time_slot, '-', 2)), 'HH12:MI AM')::TIME
  -- Default to 16:00 (4 PM) if format is unrecognized
  ELSE '16:00'::TIME
END
WHERE show_end_time IS NULL AND time_slot IS NOT NULL;

-- ============================================================================
-- Add comments for documentation
-- ============================================================================

COMMENT ON COLUMN bookings.confirmation_sent IS 'Whether initial WhatsApp confirmation was sent';
COMMENT ON COLUMN bookings.reminder_day_before_sent IS 'Whether day-before reminder was sent';
COMMENT ON COLUMN bookings.reminder_one_hour_sent IS 'Whether 1-hour reminder was sent';
COMMENT ON COLUMN bookings.reminder_half_hour_sent IS 'Whether 30-minute reminder was sent';
COMMENT ON COLUMN bookings.booking_created_at IS 'When the booking was created (for reminder logic)';
COMMENT ON COLUMN bookings.show_date IS 'Date of the show/booking';
COMMENT ON COLUMN bookings.show_start_time IS 'Start time of the show';
COMMENT ON COLUMN bookings.show_end_time IS 'End time of the show';

-- ============================================================================
-- Verification Queries (for manual testing)
-- ============================================================================

-- Check that all columns were added
-- SELECT column_name, data_type, column_default 
-- FROM information_schema.columns 
-- WHERE table_name = 'bookings' 
-- AND column_name IN ('confirmation_sent', 'reminder_day_before_sent', 'reminder_one_hour_sent', 
--                     'reminder_half_hour_sent', 'booking_created_at', 'show_date', 
--                     'show_start_time', 'show_end_time');

-- Check that indexes were created
-- SELECT indexname, indexdef 
-- FROM pg_indexes 
-- WHERE tablename = 'bookings' 
-- AND indexname LIKE 'idx_bookings_%';

-- Verify data migration worked
-- SELECT id, booking_date, time_slot, show_date, show_start_time, show_end_time 
-- FROM bookings 
-- LIMIT 10;
