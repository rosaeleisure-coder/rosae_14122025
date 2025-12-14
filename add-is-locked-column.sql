-- Migration: Add is_locked column to bookings table
-- Run this SQL directly on your PostgreSQL database

-- Check if column already exists, if not, add it
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'bookings' 
        AND column_name = 'is_locked'
    ) THEN
        ALTER TABLE bookings 
        ADD COLUMN is_locked INTEGER NOT NULL DEFAULT 0;
        
        RAISE NOTICE 'Column is_locked added successfully';
    ELSE
        RAISE NOTICE 'Column is_locked already exists';
    END IF;
END $$;

