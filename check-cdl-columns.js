/**
 * Diagnostic Script: Check cdl_links table columns
 * This script checks what columns exist in your cdl_links table
 */

import postgres from "postgres";
import { config } from "dotenv";

config();

if (!process.env.DATABASE_URL) {
  console.error("❌ DATABASE_URL environment variable is not set");
  process.exit(1);
}

const sql = postgres(process.env.DATABASE_URL);

async function checkColumns() {
  try {
    console.log("🔍 Checking cdl_links table structure...\n");

    // Get all columns in cdl_links table
    const columns = await sql`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'cdl_links'
      ORDER BY ordinal_position
    `;

    console.log(`Found ${columns.length} columns in cdl_links table:\n`);
    
    const columnNames = columns.map(c => c.column_name);
    
    console.table(
      columns.map((col) => ({
        Column: col.column_name,
        Type: col.data_type,
        Nullable: col.is_nullable,
        Default: col.column_default ? col.column_default.substring(0, 30) : 'NULL',
      }))
    );

    // Check for required columns
    console.log("\n📋 Required Columns Check:\n");
    
    const requiredColumns = [
      'id',
      'token',
      'booking_id',
      'booking_date',
      'cake_points',
      'theme_points',
      'decoration_points',
      'total_points',
      'status',
      'created_by',
      'created_at',
      'updated_at'
    ];

    const missingColumns = [];
    
    requiredColumns.forEach(col => {
      const exists = columnNames.includes(col);
      const status = exists ? '✅' : '❌';
      console.log(`${status} ${col}`);
      if (!exists) {
        missingColumns.push(col);
      }
    });

    if (missingColumns.length > 0) {
      console.log("\n⚠️  MISSING COLUMNS DETECTED!\n");
      console.log("The following columns are missing from cdl_links table:");
      missingColumns.forEach(col => {
        console.log(`  ❌ ${col}`);
      });
      console.log("\n🔧 To fix this, run:");
      console.log("   node run-cdl-fix-migration.js\n");
    } else {
      console.log("\n✅ All required columns are present!\n");
    }

  } catch (error) {
    console.error("\n❌ Error checking columns:");
    console.error(error.message);
  } finally {
    await sql.end();
  }
}

checkColumns();
