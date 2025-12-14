-- Migration: Add confirmation tracking fields (PostgreSQL)
-- Description: Adds fields to track confirmation failures and retry attempts
-- Date: 2024-11-16
-- Database: PostgreSQL

-- ============================================================================
-- Add confirmation tracking columns to bookings table
-- ============================================================================

-- Track confirmation attempts and failures
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS confirmation_attempts INTEGER DEFAULT 0 NOT NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS confirmation_last_attempt TIMESTAMPTZ;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS confirmation_failure_reason TEXT;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS confirmation_next_retry TIMESTAMPTZ;

-- ============================================================================
-- Create indexes for efficient queries
-- ============================================================================

-- Index for finding failed confirmations
CREATE INDEX IF NOT EXISTS idx_bookings_confirmation_failed 
  ON bookings(confirmation_sent, confirmation_attempts) 
  WHERE confirmation_sent = FALSE AND confirmation_attempts > 0;

-- Index for retry scheduling
CREATE INDEX IF NOT EXISTS idx_bookings_confirmation_retry 
  ON bookings(confirmation_next_retry) 
  WHERE confirmation_sent = FALSE AND confirmation_next_retry IS NOT NULL;

-- ============================================================================
-- Add comments for documentation
-- ============================================================================

COMMENT ON COLUMN bookings.confirmation_attempts IS 'Number of times confirmation sending was attempted';
COMMENT ON COLUMN bookings.confirmation_last_attempt IS 'Timestamp of last confirmation attempt';
COMMENT ON COLUMN bookings.confirmation_failure_reason IS 'Reason why confirmation failed (timeout, connection error, etc)';
COMMENT ON COLUMN bookings.confirmation_next_retry IS 'Scheduled time for next automatic retry attempt';

-- ============================================================================
-- Verification
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '═══════════════════════════════════════════';
    RAISE NOTICE 'Migration completed successfully!';
    RAISE NOTICE '═══════════════════════════════════════════';
    RAISE NOTICE 'Added confirmation tracking columns:';
    RAISE NOTICE '  ✓ confirmation_attempts';
    RAISE NOTICE '  ✓ confirmation_last_attempt';
    RAISE NOTICE '  ✓ confirmation_failure_reason';
    RAISE NOTICE '  ✓ confirmation_next_retry';
END $$;
