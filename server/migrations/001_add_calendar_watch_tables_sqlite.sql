-- Migration: Add Calendar Watch Tables and Columns (SQLite)
-- Description: Creates tables for real-time calendar sync with Google Calendar webhooks
-- Date: 2024-11-14

-- ============================================================================
-- SQLite Migration
-- ============================================================================

-- Create calendar_watch_channels table
CREATE TABLE IF NOT EXISTS calendar_watch_channels (
  id TEXT PRIMARY KEY DEFAULT (
    hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
    substr(hex(randomblob(2)),2) || '-' ||
    substr('89ab',abs(random()) % 4 + 1, 1) ||
    substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))
  ),
  channel_id TEXT NOT NULL UNIQUE,
  resource_id TEXT NOT NULL,
  calendar_id TEXT NOT NULL DEFAULT 'primary',
  expiration INTEGER NOT NULL,
  sync_token TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for calendar_watch_channels
CREATE INDEX IF NOT EXISTS idx_watch_channels_active ON calendar_watch_channels(is_active);
CREATE INDEX IF NOT EXISTS idx_watch_channels_expiration ON calendar_watch_channels(expiration);
CREATE INDEX IF NOT EXISTS idx_watch_channels_channel_id ON calendar_watch_channels(channel_id);

-- Add google_event_id column to bookings table (if not exists)
-- Note: SQLite doesn't support IF NOT EXISTS for ALTER TABLE ADD COLUMN
-- This will be handled in the initialization code

-- Create calendar_sync_logs table
CREATE TABLE IF NOT EXISTS calendar_sync_logs (
  id TEXT PRIMARY KEY DEFAULT (
    hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
    substr(hex(randomblob(2)),2) || '-' ||
    substr('89ab',abs(random()) % 4 + 1, 1) ||
    substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))
  ),
  timestamp TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  operation TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('success', 'error', 'warning')),
  details TEXT,
  event_id TEXT,
  booking_id TEXT REFERENCES bookings(id),
  error_message TEXT,
  duration_ms INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for calendar_sync_logs
CREATE INDEX IF NOT EXISTS idx_sync_logs_timestamp ON calendar_sync_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_sync_logs_status ON calendar_sync_logs(status);
CREATE INDEX IF NOT EXISTS idx_sync_logs_event_id ON calendar_sync_logs(event_id);
CREATE INDEX IF NOT EXISTS idx_sync_logs_booking_id ON calendar_sync_logs(booking_id);
