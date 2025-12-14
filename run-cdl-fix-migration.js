/**
 * PostgreSQL Migration Script: Fix missing columns in cdl_links table
 * This script adds booking_date and created_by columns that are missing from production
 */

import postgres from "postgres";
import { config } from "dotenv";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
config();

if (!process.env.DATABASE_URL) {
  console.error("❌ DATABASE_URL environment variable is not set");
  console.error("   Please set DATABASE_URL in your .env file");
  process.exit(1);
}

console.log("🔄 Starting PostgreSQL migration to fix cdl_links table...\n");
console.log(
  "Database:",
  process.env.DATABASE_URL.replace(/:[^:@]*@/, ":***@"),
  "\n"
);

const sql = postgres(process.env.DATABASE_URL);

async function runMigration() {
  try {
    console.log("═══════════════════════════════════════════");
    console.log("  CDL Links Table - Missing Columns Fix");
    console.log("═══════════════════════════════════════════\n");

    // Step 1: Check current table structure
    console.log("Step 1: Checking current table structure...");
    const columns = await sql`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns
      WHERE table_name = 'cdl_links'
      ORDER BY ordinal_position
    `;

    console.log(`Found ${columns.length} columns in cdl_links table:`);
    columns.forEach((col) => {
      console.log(`  - ${col.column_name} (${col.data_type})`);
    });
    console.log();

    // Step 2: Add booking_date column if missing
    console.log("Step 2: Adding booking_date column...");
    const hasBookingDate = columns.some((col) => col.column_name === "booking_date");
    
    if (hasBookingDate) {
      console.log("✓ Column 'booking_date' already exists\n");
    } else {
      await sql`ALTER TABLE cdl_links ADD COLUMN booking_date TEXT`;
      console.log("✓ Column 'booking_date' added successfully\n");
    }

    // Step 3: Add created_by column if missing
    console.log("Step 3: Adding created_by column...");
    const hasCreatedBy = columns.some((col) => col.column_name === "created_by");
    
    if (hasCreatedBy) {
      console.log("✓ Column 'created_by' already exists\n");
    } else {
      await sql`ALTER TABLE cdl_links ADD COLUMN created_by TEXT REFERENCES users(id)`;
      console.log("✓ Column 'created_by' added successfully\n");
    }

    // Step 4: Populate booking_date from bookings table
    console.log("Step 4: Populating booking_date from bookings table...");
    const updateResult = await sql`
      UPDATE cdl_links
      SET booking_date = bookings.booking_date
      FROM bookings
      WHERE bookings.id = cdl_links.booking_id
        AND cdl_links.booking_date IS NULL
    `;

    console.log(`✓ Updated ${updateResult.count} CDL link records with booking dates\n`);

    // Step 5: Create indexes
    console.log("Step 5: Creating indexes...");
    
    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_cdl_links_booking_date ON cdl_links(booking_date)`;
      console.log("✓ Index on booking_date created");
    } catch (error) {
      if (error.message.includes("already exists")) {
        console.log("✓ Index on booking_date already exists");
      } else {
        throw error;
      }
    }

    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_cdl_links_created_by ON cdl_links(created_by)`;
      console.log("✓ Index on created_by created\n");
    } catch (error) {
      if (error.message.includes("already exists")) {
        console.log("✓ Index on created_by already exists\n");
      } else {
        throw error;
      }
    }

    // Step 6: Verify the migration
    console.log("Step 6: Verifying migration...");
    const stats = await sql`
      SELECT
        COUNT(*) as total,
        COUNT(booking_date) as with_date,
        COUNT(created_by) as with_creator
      FROM cdl_links
    `;

    const stat = stats[0];
    console.log("\nMigration Statistics:");
    console.log(`  Total CDL Links: ${stat.total}`);
    console.log(`  With Booking Date: ${stat.with_date}`);
    console.log(`  With Creator: ${stat.with_creator}`);

    // Step 7: Show updated table structure
    console.log("\nStep 7: Verifying updated table structure...");
    const updatedColumns = await sql`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'cdl_links'
      ORDER BY ordinal_position
    `;

    console.log("\nUpdated cdl_links table structure:");
    updatedColumns.forEach((col) => {
      const isNew = col.column_name === "booking_date" || col.column_name === "created_by";
      const marker = isNew ? " ✨ NEW" : "";
      console.log(`  - ${col.column_name} (${col.data_type})${marker}`);
    });

    // Step 8: Show sample data
    console.log("\nStep 8: Sample data verification...");
    const samples = await sql`
      SELECT
        cdl_links.id,
        cdl_links.booking_id,
        cdl_links.booking_date,
        cdl_links.created_by,
        cdl_links.status,
        bookings.booking_date as actual_booking_date
      FROM cdl_links
      LEFT JOIN bookings ON bookings.id = cdl_links.booking_id
      LIMIT 3
    `;

    if (samples.length > 0) {
      console.log("\nSample CDL Links:");
      console.table(
        samples.map((link) => ({
          id: link.id.substring(0, 8) + "...",
          booking_id: link.booking_id.substring(0, 8) + "...",
          booking_date: link.booking_date || "NULL",
          created_by: link.created_by ? link.created_by.substring(0, 8) + "..." : "NULL",
          status: link.status,
        }))
      );
    } else {
      console.log("\nNo CDL links found in database (this is normal for new installations)");
    }

    console.log("\n═══════════════════════════════════════════");
    console.log("✅ MIGRATION COMPLETED SUCCESSFULLY");
    console.log("═══════════════════════════════════════════");
    console.log("\nThe following columns have been added to cdl_links:");
    console.log("  ✓ booking_date - Synced from bookings table");
    console.log("  ✓ created_by - Tracks who created the link");
    console.log("\nYou can now:");
    console.log("  1. Restart your server");
    console.log("  2. Create CDL links without errors");
    console.log("  3. View booking dates in Customer Orders page\n");
  } catch (error) {
    console.error("\n❌ MIGRATION FAILED");
    console.error("Error:", error.message);
    console.error("\nStack trace:");
    console.error(error.stack);
    console.error("\nPlease check:");
    console.error("  1. DATABASE_URL is correct in .env file");
    console.error("  2. Database is accessible");
    console.error("  3. You have permission to ALTER tables");
    process.exit(1);
  } finally {
    await sql.end();
  }
}

// Run the migration
runMigration();
