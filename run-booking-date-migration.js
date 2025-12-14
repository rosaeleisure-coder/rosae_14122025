/**
 * Migration Script: Add booking_date column to cdl_links
 * This script adds the booking_date field and populates it from existing bookings
 */

import Database from "better-sqlite3";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = join(__dirname, "rosae.db");
const db = new Database(dbPath);

console.log("Starting booking_date migration for cdl_links...\n");

try {
  // Check if column already exists
  const tableInfo = db.pragma("table_info(cdl_links)");
  const columnExists = tableInfo.some((col) => col.name === "booking_date");

  if (columnExists) {
    console.log("✓ Column 'booking_date' already exists in cdl_links table");
  } else {
    console.log("Adding 'booking_date' column to cdl_links table...");
    db.exec("ALTER TABLE cdl_links ADD COLUMN booking_date TEXT;");
    console.log("✓ Column added successfully");
  }

  // Populate existing records with booking dates
  console.log("\nPopulating existing cdl_links with booking dates...");
  const result = db
    .prepare(
      `
    UPDATE cdl_links
    SET booking_date = (
      SELECT booking_date
      FROM bookings
      WHERE bookings.id = cdl_links.booking_id
    )
    WHERE booking_date IS NULL
  `
    )
    .run();

  console.log(`✓ Updated ${result.changes} CDL link records with booking dates`);

  // Verify the migration
  console.log("\nVerifying migration...");
  const cdlLinks = db
    .prepare(
      `
    SELECT
      cdl_links.id,
      cdl_links.booking_id,
      cdl_links.booking_date,
      bookings.booking_date as actual_booking_date
    FROM cdl_links
    LEFT JOIN bookings ON bookings.id = cdl_links.booking_id
    LIMIT 5
  `
    )
    .all();

  console.log("\nSample CDL Links:");
  console.table(
    cdlLinks.map((link) => ({
      id: link.id.substring(0, 8) + "...",
      booking_id: link.booking_id.substring(0, 8) + "...",
      cdl_booking_date: link.booking_date || "NULL",
      actual_booking_date: link.actual_booking_date || "NULL",
      synced: link.booking_date === link.actual_booking_date ? "✓" : "✗",
    }))
  );

  // Count statistics
  const stats = db
    .prepare(
      `
    SELECT
      COUNT(*) as total,
      COUNT(booking_date) as with_date,
      COUNT(*) - COUNT(booking_date) as missing_date
    FROM cdl_links
  `
    )
    .get();

  console.log("\nMigration Statistics:");
  console.log(`- Total CDL Links: ${stats.total}`);
  console.log(`- With Booking Date: ${stats.with_date}`);
  console.log(`- Missing Booking Date: ${stats.missing_date}`);

  console.log("\n✓ Migration completed successfully!");
} catch (error) {
  console.error("\n✗ Migration failed:", error);
  process.exit(1);
} finally {
  db.close();
}
