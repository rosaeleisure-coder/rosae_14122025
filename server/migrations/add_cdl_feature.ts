/**
 * Migration: Add CDL (Custom Dynamic Link) Feature
 * 
 * This migration adds all tables and columns needed for the CDL feature:
 * - 10 new tables for CDL functionality
 * - 3 new columns in bookings table
 * 
 * Run this migration after backing up your database!
 */

import { db } from '../db';

export async function migrateAddCDLFeature() {
  console.log('Starting CDL feature migration...');

  try {
    // 1. Update bookings table with CDL fields
    console.log('1. Adding CDL fields to bookings table...');
    await db.run(`
      ALTER TABLE bookings ADD COLUMN cdl_link_id TEXT;
    `);
    await db.run(`
      ALTER TABLE bookings ADD COLUMN cdl_completed INTEGER NOT NULL DEFAULT 0;
    `);
    await db.run(`
      ALTER TABLE bookings ADD COLUMN cdl_submission_id TEXT;
    `);

    // 2. Create cdl_links table
    console.log('2. Creating cdl_links table...');
    await db.run(`
      CREATE TABLE cdl_links (
        id TEXT PRIMARY KEY DEFAULT (hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
           substr(hex(randomblob(2)),2) || '-' ||
           substr('89ab',abs(random()) % 4 + 1, 1) ||
           substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))),
        token TEXT NOT NULL UNIQUE,
        booking_id TEXT NOT NULL UNIQUE REFERENCES bookings(id),
        cake_points REAL NOT NULL DEFAULT 0,
        theme_points REAL NOT NULL DEFAULT 0,
        decoration_points REAL NOT NULL DEFAULT 0,
        total_points REAL NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'active',
        created_by TEXT REFERENCES users(id),
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP),
        updated_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      );
    `);
    await db.run(`CREATE INDEX idx_cdl_links_token ON cdl_links(token);`);
    await db.run(`CREATE INDEX idx_cdl_links_booking ON cdl_links(booking_id);`);

    // 3. Create cdl_themes table
    console.log('3. Creating cdl_themes table...');
    await db.run(`
      CREATE TABLE cdl_themes (
        id TEXT PRIMARY KEY DEFAULT (hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
           substr(hex(randomblob(2)),2) || '-' ||
           substr('89ab',abs(random()) % 4 + 1, 1) ||
           substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))),
        name TEXT NOT NULL,
        description TEXT,
        image_url TEXT,
        price REAL NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        selection_count INTEGER NOT NULL DEFAULT 0,
        created_by TEXT REFERENCES users(id),
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP),
        updated_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      );
    `);

    // 4. Create cdl_cakes table
    console.log('4. Creating cdl_cakes table...');
    await db.run(`
      CREATE TABLE cdl_cakes (
        id TEXT PRIMARY KEY DEFAULT (hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
           substr(hex(randomblob(2)),2) || '-' ||
           substr('89ab',abs(random()) % 4 + 1, 1) ||
           substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))),
        name TEXT NOT NULL,
        description TEXT,
        images TEXT,
        price REAL NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        selection_count INTEGER NOT NULL DEFAULT 0,
        created_by TEXT REFERENCES users(id),
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP),
        updated_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      );
    `);

    // 5. Create cdl_decorations table
    console.log('5. Creating cdl_decorations table...');
    await db.run(`
      CREATE TABLE cdl_decorations (
        id TEXT PRIMARY KEY DEFAULT (hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
           substr(hex(randomblob(2)),2) || '-' ||
           substr('89ab',abs(random()) % 4 + 1, 1) ||
           substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))),
        name TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'other',
        description TEXT,
        images TEXT,
        price REAL NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        selection_count INTEGER NOT NULL DEFAULT 0,
        created_by TEXT REFERENCES users(id),
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP),
        updated_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      );
    `);

    // 6. Create cdl_submissions table
    console.log('6. Creating cdl_submissions table...');
    await db.run(`
      CREATE TABLE cdl_submissions (
        id TEXT PRIMARY KEY DEFAULT (hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
           substr(hex(randomblob(2)),2) || '-' ||
           substr('89ab',abs(random()) % 4 + 1, 1) ||
           substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))),
        cdl_link_id TEXT NOT NULL REFERENCES cdl_links(id),
        booking_id TEXT NOT NULL REFERENCES bookings(id),
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        selected_theme_id TEXT REFERENCES cdl_themes(id),
        selected_theme_price REAL NOT NULL DEFAULT 0,
        theme_points_used REAL NOT NULL DEFAULT 0,
        selected_cakes TEXT,
        cakes_subtotal REAL NOT NULL DEFAULT 0,
        cake_points_used REAL NOT NULL DEFAULT 0,
        selected_decorations TEXT,
        decorations_subtotal REAL NOT NULL DEFAULT 0,
        decoration_points_used REAL NOT NULL DEFAULT 0,
        custom_requests TEXT,
        custom_images TEXT,
        total_points_used REAL NOT NULL DEFAULT 0,
        subtotal_amount REAL NOT NULL DEFAULT 0,
        coupon_discount REAL NOT NULL DEFAULT 0,
        final_amount_to_pay REAL NOT NULL DEFAULT 0,
        payment_status TEXT NOT NULL DEFAULT 'pending',
        payment_id TEXT,
        payment_method TEXT,
        payment_completed_at TEXT,
        submitted_at TEXT DEFAULT (CURRENT_TIMESTAMP),
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP),
        updated_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      );
    `);
    await db.run(`CREATE INDEX idx_cdl_submissions_booking ON cdl_submissions(booking_id);`);
    await db.run(`CREATE INDEX idx_cdl_submissions_payment_status ON cdl_submissions(payment_status);`);

    // 7. Create cdl_coupons table
    console.log('7. Creating cdl_coupons table...');
    await db.run(`
      CREATE TABLE cdl_coupons (
        id TEXT PRIMARY KEY DEFAULT (hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
           substr(hex(randomblob(2)),2) || '-' ||
           substr('89ab',abs(random()) % 4 + 1, 1) ||
           substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))),
        code TEXT NOT NULL UNIQUE,
        discount_type TEXT NOT NULL DEFAULT 'percentage',
        discount_value REAL NOT NULL,
        min_order_amount REAL,
        max_discount REAL,
        valid_from TEXT NOT NULL,
        valid_until TEXT NOT NULL,
        usage_limit INTEGER,
        used_count INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_by TEXT REFERENCES users(id),
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP),
        updated_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      );
    `);
    await db.run(`CREATE INDEX idx_cdl_coupons_code ON cdl_coupons(code);`);

    // 8. Create cdl_coupon_usage table
    console.log('8. Creating cdl_coupon_usage table...');
    await db.run(`
      CREATE TABLE cdl_coupon_usage (
        id TEXT PRIMARY KEY DEFAULT (hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
           substr(hex(randomblob(2)),2) || '-' ||
           substr('89ab',abs(random()) % 4 + 1, 1) ||
           substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))),
        coupon_id TEXT NOT NULL REFERENCES cdl_coupons(id),
        submission_id TEXT NOT NULL REFERENCES cdl_submissions(id),
        booking_id TEXT NOT NULL REFERENCES bookings(id),
        discount_applied REAL NOT NULL,
        used_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      );
    `);

    // 9. Create cdl_testimonials table
    console.log('9. Creating cdl_testimonials table...');
    await db.run(`
      CREATE TABLE cdl_testimonials (
        id TEXT PRIMARY KEY DEFAULT (hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
           substr(hex(randomblob(2)),2) || '-' ||
           substr('89ab',abs(random()) % 4 + 1, 1) ||
           substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))),
        submission_id TEXT REFERENCES cdl_submissions(id),
        booking_id TEXT NOT NULL REFERENCES bookings(id),
        customer_name TEXT NOT NULL,
        customer_phone TEXT,
        rating INTEGER NOT NULL,
        theme_rating INTEGER,
        cake_rating INTEGER,
        decoration_rating INTEGER,
        review_text TEXT,
        images TEXT,
        is_approved INTEGER NOT NULL DEFAULT 0,
        is_featured INTEGER NOT NULL DEFAULT 0,
        approved_by TEXT REFERENCES users(id),
        approved_at TEXT,
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      );
    `);

    // 10. Create cdl_gallery table
    console.log('10. Creating cdl_gallery table...');
    await db.run(`
      CREATE TABLE cdl_gallery (
        id TEXT PRIMARY KEY DEFAULT (hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
           substr(hex(randomblob(2)),2) || '-' ||
           substr('89ab',abs(random()) % 4 + 1, 1) ||
           substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))),
        title TEXT NOT NULL,
        description TEXT,
        theme_id TEXT REFERENCES cdl_themes(id),
        images TEXT NOT NULL,
        tags TEXT,
        is_featured INTEGER NOT NULL DEFAULT 0,
        view_count INTEGER NOT NULL DEFAULT 0,
        created_by TEXT REFERENCES users(id),
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP),
        updated_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      );
    `);

    console.log('✅ CDL feature migration completed successfully!');
    console.log('');
    console.log('Created tables:');
    console.log('  - cdl_links');
    console.log('  - cdl_themes');
    console.log('  - cdl_cakes');
    console.log('  - cdl_decorations');
    console.log('  - cdl_submissions');
    console.log('  - cdl_coupons');
    console.log('  - cdl_coupon_usage');
    console.log('  - cdl_testimonials');
    console.log('  - cdl_gallery');
    console.log('');
    console.log('Updated bookings table with CDL fields');
    console.log('');
    
    return true;
  } catch (error) {
    console.error('❌ CDL migration failed:', error);
    throw error;
  }
}

// Run migration if called directly
import { fileURLToPath } from 'url';

if (import.meta.url === `file://${process.argv[1]}` || import.meta.url.endsWith(process.argv[1])) {
  migrateAddCDLFeature()
    .then(() => {
      console.log('Migration script finished.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration script failed:', err);
      process.exit(1);
    });
}
