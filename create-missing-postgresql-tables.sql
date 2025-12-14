-- Migration script to add missing PostgreSQL tables without conflicting with existing SQLite-style tables
-- This script only creates tables that don't exist and handles boolean compatibility

BEGIN;

-- Enable UUID extension for PostgreSQL
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ========================================
-- CREATE MISSING CDL TABLES ONLY
-- ========================================

-- CDL Coupons - Discount codes (if doesn't exist)
CREATE TABLE IF NOT EXISTS cdl_coupons (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  code TEXT NOT NULL UNIQUE, -- SUMMER20, BIRTHDAY50
  discount_type TEXT NOT NULL DEFAULT 'percentage', -- percentage | fixed
  discount_value DECIMAL(8,2) NOT NULL, -- 20 (for 20%) or 500 (for ₹500 off)
  min_order_amount DECIMAL(8,2), -- Minimum order value to apply
  max_discount DECIMAL(8,2), -- Max discount cap for percentage type
  valid_from TIMESTAMP WITH TIME ZONE NOT NULL,
  valid_until TIMESTAMP WITH TIME ZONE NOT NULL,
  usage_limit INTEGER, -- null = unlimited
  used_count INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1, -- Using INTEGER for compatibility with existing tables

  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- CDL Coupon Usage Tracking (if doesn't exist)
CREATE TABLE IF NOT EXISTS cdl_coupon_usage (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  coupon_id TEXT NOT NULL REFERENCES cdl_coupons(id),
  submission_id TEXT NOT NULL REFERENCES cdl_submissions(id),
  booking_id TEXT NOT NULL REFERENCES bookings(id),
  discount_applied DECIMAL(8,2) NOT NULL,
  used_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- CDL Testimonials - Customer Reviews (if doesn't exist)
CREATE TABLE IF NOT EXISTS cdl_testimonials (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  submission_id TEXT REFERENCES cdl_submissions(id),
  booking_id TEXT NOT NULL REFERENCES bookings(id),

  -- Customer info
  customer_name TEXT NOT NULL,
  customer_phone TEXT,

  -- Ratings
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5), -- Overall 1-5
  theme_rating INTEGER CHECK (theme_rating >= 1 AND theme_rating <= 5),
  cake_rating INTEGER CHECK (cake_rating >= 1 AND cake_rating <= 5),
  decoration_rating INTEGER CHECK (decoration_rating >= 1 AND decoration_rating <= 5),

  review_text TEXT,
  images TEXT, -- JSON array of customer photos

  -- Moderation (using INTEGER for compatibility)
  is_approved INTEGER NOT NULL DEFAULT 0,
  is_featured INTEGER NOT NULL DEFAULT 0,

  approved_by TEXT REFERENCES users(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- CDL Gallery - Inspiration Gallery (if doesn't exist)
CREATE TABLE IF NOT EXISTS cdl_gallery (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  title TEXT NOT NULL,
  description TEXT,
  theme_id TEXT REFERENCES cdl_themes(id),
  images TEXT NOT NULL, -- JSON array ["url1", "url2", "url3"]
  tags TEXT, -- JSON array ["romantic", "birthday", "luxury"]

  is_featured INTEGER NOT NULL DEFAULT 0, -- Using INTEGER for compatibility
  view_count INTEGER NOT NULL DEFAULT 0,

  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- UPDATE EXISTING TABLES (ADD MISSING COLUMNS)
-- ========================================

-- Add missing columns to existing CDL tables if they don't exist

-- Update cdl_links to add missing columns
DO $$
BEGIN
  -- Add created_by if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cdl_links' AND column_name = 'created_by') THEN
    ALTER TABLE cdl_links ADD COLUMN created_by TEXT REFERENCES users(id);
  END IF;

  -- Convert data types if needed (from integer to decimal for points)
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cdl_links' AND column_name = 'total_points' AND data_type = 'integer') THEN
    ALTER TABLE cdl_links ALTER COLUMN total_points TYPE DECIMAL(8,2) USING total_points::DECIMAL(8,2);
    ALTER TABLE cdl_links ALTER COLUMN theme_points TYPE DECIMAL(8,2) USING theme_points::DECIMAL(8,2);
    ALTER TABLE cdl_links ALTER COLUMN cake_points TYPE DECIMAL(8,2) USING cake_points::DECIMAL(8,2);
    ALTER TABLE cdl_links ALTER COLUMN decoration_points TYPE DECIMAL(8,2) USING decoration_points::DECIMAL(8,2);
  END IF;
END $$;

-- Update cdl_themes to add missing columns
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cdl_themes' AND column_name = 'created_by') THEN
    ALTER TABLE cdl_themes ADD COLUMN created_by TEXT REFERENCES users(id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cdl_themes' AND column_name = 'updated_at') THEN
    ALTER TABLE cdl_themes ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
  END IF;
END $$;

-- Update cdl_cakes to add missing columns
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cdl_cakes' AND column_name = 'created_by') THEN
    ALTER TABLE cdl_cakes ADD COLUMN created_by TEXT REFERENCES users(id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cdl_cakes' AND column_name = 'updated_at') THEN
    ALTER TABLE cdl_cakes ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cdl_cakes' AND column_name = 'category') THEN
    ALTER TABLE cdl_cakes ADD COLUMN category TEXT DEFAULT 'normal';
  END IF;
END $$;

-- Update cdl_decorations to add missing columns
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cdl_decorations' AND column_name = 'created_by') THEN
    ALTER TABLE cdl_decorations ADD COLUMN created_by TEXT REFERENCES users(id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cdl_decorations' AND column_name = 'updated_at') THEN
    ALTER TABLE cdl_decorations ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cdl_decorations' AND column_name = 'category') THEN
    ALTER TABLE cdl_decorations ADD COLUMN category TEXT DEFAULT 'other';
  END IF;
END $$;

-- Update cdl_submissions to add missing columns
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cdl_submissions' AND column_name = 'custom_images') THEN
    ALTER TABLE cdl_submissions ADD COLUMN custom_images TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cdl_submissions' AND column_name = 'payment_id') THEN
    ALTER TABLE cdl_submissions ADD COLUMN payment_id TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cdl_submissions' AND column_name = 'payment_method') THEN
    ALTER TABLE cdl_submissions ADD COLUMN payment_method TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cdl_submissions' AND column_name = 'payment_completed_at') THEN
    ALTER TABLE cdl_submissions ADD COLUMN payment_completed_at TIMESTAMP WITH TIME ZONE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cdl_submissions' AND column_name = 'submitted_at') THEN
    ALTER TABLE cdl_submissions ADD COLUMN submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
  END IF;
END $$;

-- ========================================
-- CREATE MISSING INDEXES
-- ========================================

-- CDL specific indexes
CREATE INDEX IF NOT EXISTS idx_cdl_coupons_code ON cdl_coupons(code);
CREATE INDEX IF NOT EXISTS idx_cdl_coupons_is_active ON cdl_coupons(is_active);
CREATE INDEX IF NOT EXISTS idx_cdl_coupon_usage_coupon_id ON cdl_coupon_usage(coupon_id);
CREATE INDEX IF NOT EXISTS idx_cdl_coupon_usage_submission_id ON cdl_coupon_usage(submission_id);
CREATE INDEX IF NOT EXISTS idx_cdl_testimonials_booking_id ON cdl_testimonials(booking_id);
CREATE INDEX IF NOT EXISTS idx_cdl_testimonials_is_approved ON cdl_testimonials(is_approved);
CREATE INDEX IF NOT EXISTS idx_cdl_gallery_theme_id ON cdl_gallery(theme_id);
CREATE INDEX IF NOT EXISTS idx_cdl_gallery_is_featured ON cdl_gallery(is_featured);

-- Additional indexes for existing CDL tables
CREATE INDEX IF NOT EXISTS idx_cdl_links_booking_id ON cdl_links(booking_id);
CREATE INDEX IF NOT EXISTS idx_cdl_links_status ON cdl_links(status);
CREATE INDEX IF NOT EXISTS idx_cdl_submissions_cdl_link_id ON cdl_submissions(cdl_link_id);
CREATE INDEX IF NOT EXISTS idx_cdl_submissions_payment_status ON cdl_submissions(payment_status);
CREATE INDEX IF NOT EXISTS idx_cdl_submissions_submitted_at ON cdl_submissions(submitted_at);
CREATE INDEX IF NOT EXISTS idx_cdl_themes_is_active ON cdl_themes(is_active);
CREATE INDEX IF NOT EXISTS idx_cdl_cakes_is_active ON cdl_cakes(is_active);
CREATE INDEX IF NOT EXISTS idx_cdl_cakes_category ON cdl_cakes(category);
CREATE INDEX IF NOT EXISTS idx_cdl_decorations_is_active ON cdl_decorations(is_active);
CREATE INDEX IF NOT EXISTS idx_cdl_decorations_category ON cdl_decorations(category);

-- ========================================
-- INSERT SAMPLE DATA FOR NEW TABLES
-- ========================================

-- Insert sample coupon
INSERT INTO cdl_coupons (id, code, discount_type, discount_value, min_order_amount, valid_from, valid_until, is_active, created_by) VALUES
  ('coupon-001', 'WELCOME50', 'fixed', 50.00, 500.00, '2024-01-01 00:00:00+00:00', '2024-12-31 23:59:59+00:00', 1, 'admin-001')
ON CONFLICT (code) DO NOTHING;

INSERT INTO cdl_coupons (id, code, discount_type, discount_value, min_order_amount, valid_from, valid_until, is_active, created_by) VALUES
  ('coupon-002', 'BIRTHDAY20', 'percentage', 20.00, 1000.00, '2024-01-01 00:00:00+00:00', '2024-12-31 23:59:59+00:00', 1, 'admin-001')
ON CONFLICT (code) DO NOTHING;

-- Insert sample testimonial
INSERT INTO cdl_testimonials (id, booking_id, customer_name, customer_phone, rating, theme_rating, cake_rating, decoration_rating, review_text, is_approved) VALUES
  ('testimonial-001', (SELECT id FROM bookings LIMIT 1), 'Happy Customer', '+91 9876543210', 5, 5, 5, 4, 'Amazing experience! The setup was perfect and the cake was delicious. Highly recommend!', 1)
ON CONFLICT (id) DO NOTHING;

-- Insert sample gallery item
INSERT INTO cdl_gallery (id, title, description, images, tags, is_featured) VALUES
  ('gallery-001', 'Romantic Evening Setup', 'Beautiful romantic setup with candles and rose petals', '["https://example.com/romantic1.jpg", "https://example.com/romantic2.jpg"]', '["romantic", "candles", "roses"]', 1)
ON CONFLICT (id) DO NOTHING;

-- ========================================
-- UPDATE EXISTING DATA IF NEEDED
-- ========================================

-- Update created_by for existing records where it's null
UPDATE cdl_themes SET created_by = 'admin-001' WHERE created_by IS NULL;
UPDATE cdl_cakes SET created_by = 'admin-001' WHERE created_by IS NULL;
UPDATE cdl_decorations SET created_by = 'admin-001' WHERE created_by IS NULL;
UPDATE cdl_links SET created_by = 'admin-001' WHERE created_by IS NULL;

-- Set default categories if they're null
UPDATE cdl_cakes SET category = 'normal' WHERE category IS NULL;
UPDATE cdl_decorations SET category = 'other' WHERE category IS NULL;

COMMIT;

-- Display completion message
DO $$
BEGIN
  RAISE NOTICE 'PostgreSQL CDL migration completed successfully!';
  RAISE NOTICE 'Added missing tables: cdl_coupons, cdl_coupon_usage, cdl_testimonials, cdl_gallery';
  RAISE NOTICE 'Updated existing tables with missing columns';
  RAISE NOTICE 'Created performance indexes';
  RAISE NOTICE 'Inserted sample data';
END $$;
