-- Add CRM fields to bookings table
ALTER TABLE bookings ADD COLUMN booking_type TEXT;
ALTER TABLE bookings ADD COLUMN customer_category TEXT;
