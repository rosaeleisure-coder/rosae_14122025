-- Migration: Add Calendar Watch Tables and Columns
-- Description: Creates tables for real-time calendar sync with Google Calendar webhooks
-- Date: 2024-11-14

-- ============================================================================
-- PostgreSQL Migration
-- ============================================================================

-- Create calendar_watch_channels table
CREATE TABLE IF NOT EXISTS calendar_watch_channels (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  channel_id TEXT NOT NULL UNIQUE,
  resource_id TEXT NOT NULL,
  calendar_id TEXT NOT NULL DEFAULT 'primary',
  expiration BIGINT NOT NULL,
  sync_token TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for calendar_watch_channels
CREATE INDEX IF NOT EXISTS idx_watch_channels_active ON calendar_watch_channels(is_active);
CREATE INDEX IF NOT EXISTS idx_watch_channels_expiration ON calendar_watch_channels(expiration);
CREATE INDEX IF NOT EXISTS idx_watch_channels_channel_id ON calendar_watch_channels(channel_id);

-- Add google_event_id column to bookings table
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS google_event_id TEXT;

-- Create unique constraint and index for google_event_id
CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_google_event_id_unique ON bookings(google_event_id) WHERE google_event_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_bookings_google_event_id ON bookings(google_event_id);

-- Create composite index for duplicate detection
CREATE INDEX IF NOT EXISTS idx_bookings_phone_date_slot ON bookings(phone_number, booking_date, time_slot) WHERE phone_number IS NOT NULL;

-- Create calendar_sync_logs table
CREATE TABLE IF NOT EXISTS calendar_sync_logs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  operation TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('success', 'error', 'warning')),
  details TEXT,
  event_id TEXT,
  booking_id TEXT REFERENCES bookings(id),
  error_message TEXT,
  duration_ms INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for calendar_sync_logs
CREATE INDEX IF NOT EXISTS idx_sync_logs_timestamp ON calendar_sync_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_sync_logs_status ON calendar_sync_logs(status);
CREATE INDEX IF NOT EXISTS idx_sync_logs_event_id ON calendar_sync_logs(event_id);
CREATE INDEX IF NOT EXISTS idx_sync_logs_booking_id ON calendar_sync_logs(booking_id);

-- Add comment to tables
COMMENT ON TABLE calendar_watch_channels IS 'Stores Google Calendar watch channel metadata for real-time sync';
COMMENT ON TABLE calendar_sync_logs IS 'Audit trail for all calendar sync operations';
COMMENT ON COLUMN bookings.google_event_id IS 'Google Calendar event ID for duplicate detection and tracking';
