/**
 * PostgreSQL Migration Script: Add created_by to ALL CDL tables
 * This script adds the created_by column to all CDL tables that need it
 */

import postgres from "postgres";
import { config } from "dotenv";

config();

if (!process.env.DATABASE_URL) {
  console.error("❌ DATABASE_URL environment variable is not set");
  console.error("   Please set DATABASE_URL in your .env file");
  process.exit(1);
}

console.log("🔄 Starting complete CDL tables fix...\n");
console.log(
  "Database:",
  process.env.DATABASE_URL.replace(/:[^:@]*@/, ":***@"),
  "\n"
);

const sql = postgres(process.env.DATABASE_URL);

async function runMigration() {
  try {
    console.log("═══════════════════════════════════════════");
    console.log("  Complete CDL Tables Fix");
    console.log("  Adding created_by to all CDL tables");
    console.log("═══════════════════════════════════════════\n");

    const tables = [
      'cdl_links',
      'cdl_themes',
      'cdl_cakes',
      'cdl_decorations',
      'cdl_coupons',
      'cdl_gallery'
    ];

    for (const table of tables) {
      console.log(`\n📋 Processing table: ${table}`);
      
      // Check if created_by column exists
      const columns = await sql`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_name = ${table}
          AND column_name = 'created_by'
      `;

      if (columns.length > 0) {
        console.log(`  ✓ Column 'created_by' already exists in ${table}`);
      } else {
        console.log(`  ➕ Adding 'created_by' column to ${table}...`);
        await sql`ALTER TABLE ${sql(table)} ADD COLUMN created_by TEXT REFERENCES users(id)`;
        console.log(`  ✓ Column added successfully`);
      }

      // Create index
      const indexName = `idx_${table}_created_by`;
      try {
        await sql`CREATE INDEX IF NOT EXISTS ${sql(indexName)} ON ${sql(table)}(created_by)`;
        console.log(`  ✓ Index created: ${indexName}`);
      } catch (error) {
        if (error.message.includes("already exists")) {
          console.log(`  ✓ Index already exists: ${indexName}`);
        } else {
          throw error;
        }
      }
    }

    // Verification
    console.log("\n\n═══════════════════════════════════════════");
    console.log("  Verification");
    console.log("═══════════════════════════════════════════\n");

    for (const table of tables) {
      const columns = await sql`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_name = ${table}
          AND column_name = 'created_by'
      `;

      const status = columns.length > 0 ? '✅' : '❌';
      console.log(`${status} ${table}.created_by`);
    }

    console.log("\n═══════════════════════════════════════════");
    console.log("✅ MIGRATION COMPLETED SUCCESSFULLY");
    console.log("═══════════════════════════════════════════");
    console.log("\nAll CDL tables now have the created_by column.");
    console.log("\nYou can now:");
    console.log("  1. Restart your server");
    console.log("  2. Open CDL links without errors");
    console.log("  3. Create and manage CDL items\n");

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
