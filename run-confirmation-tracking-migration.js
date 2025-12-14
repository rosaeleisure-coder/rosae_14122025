/**
 * PostgreSQL Migration Script: Add confirmation tracking
 * This script adds fields to track confirmation failures and retries
 */

import postgres from "postgres";
import { config } from "dotenv";

config();

if (!process.env.DATABASE_URL) {
  console.error("❌ DATABASE_URL environment variable is not set");
  process.exit(1);
}

console.log("🔄 Starting confirmation tracking migration...\n");

const sql = postgres(process.env.DATABASE_URL);

async function runMigration() {
  try {
    console.log("═══════════════════════════════════════════");
    console.log("  Confirmation Tracking Migration");
    console.log("═══════════════════════════════════════════\n");

    const columns = [
      'confirmation_attempts',
      'confirmation_last_attempt',
      'confirmation_failure_reason',
      'confirmation_next_retry'
    ];

    for (const column of columns) {
      const exists = await sql`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_name = 'bookings'
          AND column_name = ${column}
      `;

      if (exists.length > 0) {
        console.log(`✓ Column '${column}' already exists`);
      } else {
        console.log(`➕ Adding column '${column}'...`);
        
        if (column === 'confirmation_attempts') {
          await sql`ALTER TABLE bookings ADD COLUMN confirmation_attempts INTEGER DEFAULT 0 NOT NULL`;
        } else if (column === 'confirmation_last_attempt') {
          await sql`ALTER TABLE bookings ADD COLUMN confirmation_last_attempt TIMESTAMPTZ`;
        } else if (column === 'confirmation_failure_reason') {
          await sql`ALTER TABLE bookings ADD COLUMN confirmation_failure_reason TEXT`;
        } else if (column === 'confirmation_next_retry') {
          await sql`ALTER TABLE bookings ADD COLUMN confirmation_next_retry TIMESTAMPTZ`;
        }
        
        console.log(`✓ Column '${column}' added successfully`);
      }
    }

    // Create indexes
    console.log("\n📋 Creating indexes...");
    
    await sql`
      CREATE INDEX IF NOT EXISTS idx_bookings_confirmation_failed 
      ON bookings(confirmation_sent, confirmation_attempts) 
      WHERE confirmation_sent = FALSE AND confirmation_attempts > 0
    `;
    console.log("✓ Index for failed confirmations created");

    await sql`
      CREATE INDEX IF NOT EXISTS idx_bookings_confirmation_retry 
      ON bookings(confirmation_next_retry) 
      WHERE confirmation_sent = FALSE AND confirmation_next_retry IS NOT NULL
    `;
    console.log("✓ Index for retry scheduling created");

    console.log("\n═══════════════════════════════════════════");
    console.log("✅ MIGRATION COMPLETED SUCCESSFULLY");
    console.log("═══════════════════════════════════════════");
    console.log("\nConfirmation tracking is now enabled!");
    console.log("You can now:");
    console.log("  1. Track failed confirmation attempts");
    console.log("  2. View failure reasons");
    console.log("  3. Schedule automatic retries");
    console.log("  4. Monitor confirmation success rates\n");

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

runMigration();
