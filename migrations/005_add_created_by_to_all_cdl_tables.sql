-- Migration: Add created_by column to all CDL tables (PostgreSQL)
-- Description: Adds created_by column to cdl_themes, cdl_cakes, cdl_decorations, cdl_coupons, cdl_gallery
-- Date: 2024-11-16
-- Database: PostgreSQL

-- ============================================================================
-- Add created_by column to all CDL tables
-- ============================================================================

-- CDL Themes
ALTER TABLE cdl_themes ADD COLUMN IF NOT EXISTS created_by TEXT REFERENCES users(id);

-- CDL Cakes
ALTER TABLE cdl_cakes ADD COLUMN IF NOT EXISTS created_by TEXT REFERENCES users(id);

-- CDL Decorations
ALTER TABLE cdl_decorations ADD COLUMN IF NOT EXISTS created_by TEXT REFERENCES users(id);

-- CDL Coupons
ALTER TABLE cdl_coupons ADD COLUMN IF NOT EXISTS created_by TEXT REFERENCES users(id);

-- CDL Gallery
ALTER TABLE cdl_gallery ADD COLUMN IF NOT EXISTS created_by TEXT REFERENCES users(id);

-- CDL Testimonials (has approved_by but not created_by, so skip)
-- CDL Submissions (doesn't have created_by in schema, so skip)

-- ============================================================================
-- Create indexes for better performance
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_cdl_themes_created_by ON cdl_themes(created_by);
CREATE INDEX IF NOT EXISTS idx_cdl_cakes_created_by ON cdl_cakes(created_by);
CREATE INDEX IF NOT EXISTS idx_cdl_decorations_created_by ON cdl_decorations(created_by);
CREATE INDEX IF NOT EXISTS idx_cdl_coupons_created_by ON cdl_coupons(created_by);
CREATE INDEX IF NOT EXISTS idx_cdl_gallery_created_by ON cdl_gallery(created_by);

-- ============================================================================
-- Add comments for documentation
-- ============================================================================

COMMENT ON COLUMN cdl_themes.created_by IS 'User ID of staff member who created this theme';
COMMENT ON COLUMN cdl_cakes.created_by IS 'User ID of staff member who created this cake';
COMMENT ON COLUMN cdl_decorations.created_by IS 'User ID of staff member who created this decoration';
COMMENT ON COLUMN cdl_coupons.created_by IS 'User ID of staff member who created this coupon';
COMMENT ON COLUMN cdl_gallery.created_by IS 'User ID of staff member who created this gallery item';

-- ============================================================================
-- Verification
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '═══════════════════════════════════════════';
    RAISE NOTICE 'Migration completed successfully!';
    RAISE NOTICE '═══════════════════════════════════════════';
    RAISE NOTICE 'Added created_by column to:';
    RAISE NOTICE '  ✓ cdl_themes';
    RAISE NOTICE '  ✓ cdl_cakes';
    RAISE NOTICE '  ✓ cdl_decorations';
    RAISE NOTICE '  ✓ cdl_coupons';
    RAISE NOTICE '  ✓ cdl_gallery';
END $$;
