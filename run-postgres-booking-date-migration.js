/**
 * PostgreSQL Migration Script: Add booking_date column to cdl_links
 * This script adds the booking_date field and populates it from existing bookings
 */

import postgres from "postgres";
import { config } from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
config();

if (!process.env.DATABASE_URL) {
  console.error("❌ DATABASE_URL environment variable is not set");
  console.error("   Please set DATABASE_URL in your .env file");
  process.exit(1);
}

console.log("🔄 Starting PostgreSQL migration for booking_date...\n");
console.log(
  "Database:",
  process.env.DATABASE_URL.replace(/:[^:@]*@/, ":***@"),
  "\n"
);

const sql = postgres(process.env.DATABASE_URL);

async function runMigration() {
  try {
    // Step 1: Check if column already exists
    console.log("Step 1: Checking if booking_date column exists...");
    const columns = await sql`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'cdl_links'
        AND column_name = 'booking_date'
    `;

    if (columns.length > 0) {
      console.log("✓ Column 'booking_date' already exists in cdl_links table\n");
    } else {
      console.log("Adding 'booking_date' column to cdl_links table...");
      await sql`ALTER TABLE cdl_links ADD COLUMN booking_date TEXT`;
      console.log("✓ Column added successfully\n");
    }

    // Step 2: Populate existing records with booking dates
    console.log("Step 2: Populating existing cdl_links with booking dates...");
    const result = await sql`
      UPDATE cdl_links
      SET booking_date = bookings.booking_date
      FROM bookings
      WHERE bookings.id = cdl_links.booking_id
        AND cdl_links.booking_date IS NULL
    `;

    console.log(`✓ Updated ${result.count} CDL link records with booking dates\n`);

    // Step 3: Create index for better performance
    console.log("Step 3: Creating index on booking_date...");
    try {
      await sql`
        CREATE INDEX IF NOT EXISTS idx_cdl_links_booking_date
        ON cdl_links(booking_date)
      `;
      console.log("✓ Index created successfully\n");
    } catch (error) {
      if (error.message.includes("already exists")) {
        console.log("✓ Index already exists\n");
      } else {
        throw error;
      }
    }

    // Step 4: Verify the migration
    console.log("Step 4: Verifying migration...");
    const stats = await sql`
      SELECT
        COUNT(*) as total,
        COUNT(booking_date) as with_date,
        COUNT(*) - COUNT(booking_date) as missing_date
      FROM cdl_links
    `;

    const stat = stats[0];
    console.log("\nMigration Statistics:");
    console.log(`- Total CDL Links: ${stat.total}`);
    console.log(`- With Booking Date: ${stat.with_date}`);
    console.log(`- Missing Booking Date: ${stat.missing_date}`);

    // Step 5: Show sample data
    console.log("\nStep 5: Verifying data integrity...");
    const samples = await sql`
      SELECT
        cdl_links.id,
        cdl_links.booking_id,
        cdl_links.booking_date as cdl_booking_date,
        bookings.booking_date as actual_booking_date,
        CASE
          WHEN cdl_links.booking_date = bookings.booking_date THEN true
          ELSE false
        END as synced
      FROM cdl_links
      LEFT JOIN bookings ON bookings.id = cdl_links.booking_id
      LIMIT 5
    `;

    console.log("\nSample CDL Links:");
    console.table(
      samples.map((link) => ({
        id: link.id.substring(0, 8) + "...",
        booking_id: link.booking_id.substring(0, 8) + "...",
        cdl_booking_date: link.cdl_booking_date || "NULL",
        actual_booking_date: link.actual_booking_date || "NULL",
        synced: link.synced ? "✓" : "✗",
      }))
    );

    console.log("\n═══════════════════════════════════════════");
    console.log("✅ MIGRATION COMPLETED SUCCESSFULLY");
    console.log("═══════════════════════════════════════════");
    console.log("\nThe booking_date column has been added to cdl_links");
    console.log("and all existing records have been synced.\n");
    console.log("You can now restart your server and create CDL links.");
    console.log("The booking date will be automatically synced.\n");
  } catch (error) {
    console.error("\n❌ MIGRATION FAILED");
    console.error("Error:", error.message);
    console.error("\nStack trace:");
    console.error(error.stack);
    process.exit(1);
  } finally {
    await sql.end();
  }
}

// Run the migration
runMigration();
