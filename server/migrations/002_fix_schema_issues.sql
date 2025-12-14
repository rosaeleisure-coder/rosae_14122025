-- Migration: Fix Schema Issues for PostgreSQL
-- Description: Fixes missing columns and data type issues
-- Date: 2024-11-15

-- ============================================================================
-- PostgreSQL Migration
-- ============================================================================

-- Fix 1: Add missing cdl_link_id column to bookings table
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cdl_link_id TEXT;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cdl_completed BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cdl_submission_id TEXT;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT false;

-- Create index for cdl_link_id
CREATE INDEX IF NOT EXISTS idx_bookings_cdl_link_id ON bookings(cdl_link_id);

-- Fix 2: Add missing related_type column to notifications table
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS related_type TEXT;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS related_id TEXT;

-- Create index for notifications filtering
CREATE INDEX IF NOT EXISTS idx_notifications_related ON notifications(related_type, related_id);

-- Fix 3: Fix google_tokens table - change expiry_date from integer to bigint
-- First, check if the table exists and has the wrong type
DO $$
BEGIN
  -- Check if google_tokens table exists
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'google_tokens') THEN
    -- Check if expiry_date column exists and is integer type
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_name = 'google_tokens' 
      AND column_name = 'expiry_date' 
      AND data_type = 'integer'
    ) THEN
      -- Alter the column type to bigint
      ALTER TABLE google_tokens ALTER COLUMN expiry_date TYPE BIGINT;
    END IF;
  END IF;
END $$;

-- Fix 4: Ensure google_tokens table exists with correct schema
CREATE TABLE IF NOT EXISTS google_tokens (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  access_token TEXT,
  refresh_token TEXT,
  expiry_date BIGINT,
  token_type TEXT DEFAULT 'Bearer',
  scope TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add comments
COMMENT ON COLUMN bookings.cdl_link_id IS 'Custom Dynamic Link ID for customer feedback collection';
COMMENT ON COLUMN bookings.cdl_completed IS 'Whether customer has completed the CDL form';
COMMENT ON COLUMN bookings.cdl_submission_id IS 'CDL submission ID when customer submits feedback';
COMMENT ON COLUMN bookings.is_locked IS 'Prevents calendar sync from overwriting manually edited bookings';
COMMENT ON COLUMN notifications.related_type IS 'Type of related entity (e.g., booking, leave, etc.)';
COMMENT ON COLUMN notifications.related_id IS 'ID of related entity';
COMMENT ON COLUMN google_tokens.expiry_date IS 'Token expiry timestamp in milliseconds (bigint to support large values)';
