-- Migration: Add bookingDate column to cdl_links table
-- This allows syncing the booking date when creating CDL links

-- Add the bookingDate column to cdl_links
ALTER TABLE cdl_links ADD COLUMN booking_date TEXT;

-- Populate existing records with booking dates from the bookings table
UPDATE cdl_links
SET booking_date = (
  SELECT booking_date
  FROM bookings
  WHERE bookings.id = cdl_links.booking_id
)
WHERE booking_date IS NULL;
