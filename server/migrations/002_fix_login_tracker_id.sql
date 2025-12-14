-- Fix login_tracker table to have default ID generation for PostgreSQL
-- This fixes the "null value in column id" error

-- Drop the existing table and recreate with proper default
DROP TABLE IF EXISTS login_tracker CASCADE;

CREATE TABLE login_tracker (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT NOT NULL,
  email TEXT,
  login_time TEXT NOT NULL,
  logout_time TEXT,
  session_duration_sec INTEGER,
  device_type TEXT,
  user_agent TEXT,
  ip_address TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_login_tracker_user_id ON login_tracker(user_id);
CREATE INDEX IF NOT EXISTS idx_login_tracker_login_time ON login_tracker(login_time DESC);
