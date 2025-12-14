-- Migration: Fix missing columns in cdl_links table (PostgreSQL)
-- Description: Adds booking_date and created_by columns that are missing from production
-- Date: 2024-11-15
-- Database: PostgreSQL

-- ============================================================================
-- Add missing columns to cdl_links table
-- ============================================================================

-- Add booking_date column (synced from bookings table)
ALTER TABLE cdl_links ADD COLUMN IF NOT EXISTS booking_date TEXT;

-- Add created_by column (tracks who created the CDL link)
ALTER TABLE cdl_links ADD COLUMN IF NOT EXISTS created_by TEXT REFERENCES users(id);

-- ============================================================================
-- Populate existing records with data
-- ============================================================================

-- Populate booking_date from bookings table for existing CDL links
UPDATE cdl_links
SET booking_date = bookings.booking_date
FROM bookings
WHERE bookings.id = cdl_links.booking_id
  AND cdl_links.booking_date IS NULL;

-- ============================================================================
-- Create indexes for better performance
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_cdl_links_booking_date ON cdl_links(booking_date);
CREATE INDEX IF NOT EXISTS idx_cdl_links_created_by ON cdl_links(created_by);

-- ============================================================================
-- Add comments for documentation
-- ============================================================================

COMMENT ON COLUMN cdl_links.booking_date IS 'Booking date synced from bookings table for display and filtering';
COMMENT ON COLUMN cdl_links.created_by IS 'User ID of staff member who created this CDL link';

-- ============================================================================
-- Verification
-- ============================================================================

DO $$
DECLARE
    total_links INTEGER;
    links_with_date INTEGER;
    links_without_date INTEGER;
BEGIN
    SELECT COUNT(*) INTO total_links FROM cdl_links;
    SELECT COUNT(*) INTO links_with_date FROM cdl_links WHERE booking_date IS NOT NULL;
    SELECT COUNT(*) INTO links_without_date FROM cdl_links WHERE booking_date IS NULL;

    RAISE NOTICE '═══════════════════════════════════════════';
    RAISE NOTICE 'Migration completed successfully!';
    RAISE NOTICE '═══════════════════════════════════════════';
    RAISE NOTICE 'Total CDL Links: %', total_links;
    RAISE NOTICE 'With Booking Date: %', links_with_date;
    RAISE NOTICE 'Missing Booking Date: %', links_without_date;
    RAISE NOTICE '';
    RAISE NOTICE 'Columns added:';
    RAISE NOTICE '  ✓ booking_date';
    RAISE NOTICE '  ✓ created_by';
END $$;
