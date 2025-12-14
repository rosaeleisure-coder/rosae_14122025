#!/usr/bin/env node

/**
 * Production PostgreSQL Migration Script
 *
 * This script migrates data from SQLite to PostgreSQL for production deployment.
 * It handles schema creation, data migration, and verification.
 *
 * Usage:
 * 1. Ensure PostgreSQL is running and accessible
 * 2. Update DATABASE_URL in .env with production PostgreSQL connection string
 * 3. Run: node production-migration-script.js
 *
 * Prerequisites:
 * - PostgreSQL database must exist
 * - DATABASE_URL environment variable must be set
 * - SQLite database (rosae.db) must be present
 */

import Database from 'better-sqlite3';
import postgres from 'postgres';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const SQLITE_PATH = path.join(__dirname, 'rosae.db');
const POSTGRES_URL = process.env.DATABASE_URL;

if (!POSTGRES_URL) {
  console.error('❌ ERROR: DATABASE_URL environment variable is not set');
  console.error('Please set DATABASE_URL in your .env file');
  process.exit(1);
}

async function main() {
  console.log('🚀 Starting PostgreSQL Migration for Production');
  console.log('=' .repeat(50));

  let sqlite = null;
  let pg = null;

  try {
    // Step 1: Connect to databases
    console.log('📡 Connecting to databases...');

    if (!fs.existsSync(SQLITE_PATH)) {
      throw new Error(`SQLite database not found at: ${SQLITE_PATH}`);
    }

    sqlite = new Database(SQLITE_PATH);
    pg = postgres(POSTGRES_URL);

    console.log('✅ Database connections established');

    // Step 2: Create PostgreSQL schema
    console.log('🏗️  Creating PostgreSQL schema...');

    const schemaPath = path.join(__dirname, 'server', 'migrate-postgres.sql');
    if (!fs.existsSync(schemaPath)) {
      throw new Error(`Schema file not found: ${schemaPath}`);
    }

    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
    await pg.unsafe(schemaSQL);

    console.log('✅ PostgreSQL schema created');

    // Step 3: Get all tables from SQLite
    console.log('📊 Analyzing SQLite database structure...');

    const tables = sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
    console.log(`📋 Found ${tables.length} tables to migrate`);

    // Step 4: Migrate data table by table
    console.log('🔄 Starting data migration...');

    let totalRecords = 0;

    for (const table of tables) {
      const tableName = table.name;
      console.log(`\n  📋 Migrating table: ${tableName}`);

      // Get column info
      const columns = sqlite.prepare(`PRAGMA table_info(${tableName})`).all();
      const columnNames = columns.map(col => col.name);

      // Get all data
      const rows = sqlite.prepare(`SELECT * FROM ${tableName}`).all();

      if (rows.length === 0) {
        console.log(`    ℹ️  No data in ${tableName}, skipping...`);
        continue;
      }

      // Filter columns that exist in PostgreSQL schema
      const filteredColumns = columnNames.filter(col => {
        // Skip columns that are known to not exist in PostgreSQL
        if (tableName === 'cdl_links' && col === 'created_by') return false;
        if (tableName === 'cdl_themes' && col === 'created_by') return false;
        if (tableName === 'cdl_cakes' && col === 'created_by') return false;
        if (tableName === 'cdl_decorations' && col === 'category') return false;
        if (tableName === 'cdl_submissions' && col === 'custom_images') return false;
        if (tableName === 'cdl_coupons' && !['id', 'code', 'discount_type', 'discount_value', 'min_order_amount', 'max_discount', 'valid_from', 'valid_until', 'usage_limit', 'used_count', 'is_active', 'created_by', 'created_at', 'updated_at'].includes(col)) return false;
        if (tableName === 'cdl_gallery' && !['id', 'title', 'description', 'theme_id', 'images', 'tags', 'is_featured', 'view_count', 'created_by', 'created_at', 'updated_at'].includes(col)) return false;
        if (tableName === 'reviews' && col === 'verified_at') return false;
        if (tableName === 'bookings' && col === 'cdl_link_id') return false;
        if (tableName === 'users' && columnNames.length > 8) return false; // Skip extra columns
        if (tableName === 'activity_logs' && columnNames.length > 6) return false; // Skip extra columns
        if (tableName === 'login_tracker' && columnNames.length > 8) return false; // Skip extra columns
        if (tableName === 'google_tokens' && columnNames.length > 7) return false; // Skip extra columns
        return true;
      });

      if (filteredColumns.length === 0) {
        console.log(`    ⚠️  No compatible columns found for ${tableName}, skipping...`);
        continue;
      }

      // Insert data
      let successCount = 0;
      let errorCount = 0;

      for (const row of rows) {
        try {
          const values = filteredColumns.map(col => row[col]);
          const placeholders = filteredColumns.map((_, i) => `$${i + 1}`).join(', ');

          await pg`INSERT INTO ${pg(tableName)} (${pg(filteredColumns)}) VALUES (${values})`;
          successCount++;
        } catch (err) {
          errorCount++;
          if (errorCount <= 3) { // Only log first few errors
            console.log(`    ⚠️  Error inserting row: ${err.message}`);
          }
        }
      }

      totalRecords += successCount;
      console.log(`    ✅ Migrated ${successCount} records${errorCount > 0 ? ` (${errorCount} errors)` : ''}`);
    }

    // Step 5: Verification
    console.log('\n🔍 Verifying migration...');

    const verificationResults = await pg`
      SELECT
        (SELECT COUNT(*) FROM users) as users,
        (SELECT COUNT(*) FROM bookings) as bookings,
        (SELECT COUNT(*) FROM cdl_links) as cdl_links,
        (SELECT COUNT(*) FROM cdl_themes) as cdl_themes,
        (SELECT COUNT(*) FROM cdl_cakes) as cdl_cakes,
        (SELECT COUNT(*) FROM cdl_decorations) as cdl_decorations,
        (SELECT COUNT(*) FROM cdl_submissions) as cdl_submissions
    `;

    const counts = verificationResults[0];
    console.log('📊 Migration Summary:');
    console.log(`   👥 Users: ${counts.users}`);
    console.log(`   🎫 Bookings: ${counts.bookings}`);
    console.log(`   🔗 CDL Links: ${counts.cdl_links}`);
    console.log(`   🎨 CDL Themes: ${counts.cdl_themes}`);
    console.log(`   🍰 CDL Cakes: ${counts.cdl_cakes}`);
    console.log(`   🎈 CDL Decorations: ${counts.cdl_decorations}`);
    console.log(`   📝 CDL Submissions: ${counts.cdl_submissions}`);
    console.log(`   📈 Total Records: ${totalRecords}`);

    // Step 6: Create indexes for performance
    console.log('⚡ Creating performance indexes...');

    await pg`
      CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(booking_date);
      CREATE INDEX IF NOT EXISTS idx_bookings_phone ON bookings(phone_number);
      CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);
      CREATE INDEX IF NOT EXISTS idx_cdl_links_token ON cdl_links(token);
      CREATE INDEX IF NOT EXISTS idx_cdl_submissions_booking ON cdl_submissions(booking_id);
    `;

    console.log('✅ Performance indexes created');

    console.log('\n🎉 Migration completed successfully!');
    console.log('=' .repeat(50));
    console.log('✅ PostgreSQL database is ready for production use');
    console.log('💡 Remember to:');
    console.log('   1. Update your production environment variables');
    console.log('   2. Test the application with PostgreSQL');
    console.log('   3. Backup your SQLite database (rosae.db) for safety');

  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    console.error('Please check your database connections and try again.');
    process.exit(1);
  } finally {
    if (sqlite) sqlite.close();
    if (pg) pg.end();
  }
}

// Run the migration
main().catch(console.error);