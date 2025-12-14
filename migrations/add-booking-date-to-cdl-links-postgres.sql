-- Migration: Add booking_date column to cdl_links table (PostgreSQL)
-- This allows syncing the booking date when creating CDL links

-- Add the booking_date column to cdl_links
ALTER TABLE cdl_links ADD COLUMN IF NOT EXISTS booking_date TEXT;

-- Populate existing records with booking dates from the bookings table
UPDATE cdl_links
SET booking_date = bookings.booking_date
FROM bookings
WHERE bookings.id = cdl_links.booking_id
  AND cdl_links.booking_date IS NULL;

-- Create an index on booking_date for better query performance
CREATE INDEX IF NOT EXISTS idx_cdl_links_booking_date ON cdl_links(booking_date);

-- Verify the migration
DO $$
DECLARE
    total_links INTEGER;
    links_with_date INTEGER;
    links_without_date INTEGER;
BEGIN
    SELECT COUNT(*) INTO total_links FROM cdl_links;
    SELECT COUNT(*) INTO links_with_date FROM cdl_links WHERE booking_date IS NOT NULL;
    SELECT COUNT(*) INTO links_without_date FROM cdl_links WHERE booking_date IS NULL;

    RAISE NOTICE 'Migration completed:';
    RAISE NOTICE '  Total CDL Links: %', total_links;
    RAISE NOTICE '  With Booking Date: %', links_with_date;
    RAISE NOTICE '  Missing Booking Date: %', links_without_date;
END $$;
