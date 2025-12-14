/**
 * Script to check and fix CDL active status columns in PostgreSQL
 * This ensures the is_active columns are properly set as boolean type
 */

import postgres from "postgres";
import dotenv from "dotenv";

// Load environment variables from .env file
dotenv.config();

async function fixActiveColumns() {
  const databaseUrl = process.env.DATABASE_URL;
  
  if (!databaseUrl) {
    console.log("❌ DATABASE_URL not set");
    console.log("   This script requires PostgreSQL (DATABASE_URL must be set)");
    return;
  }

  console.log("🔧 Checking and fixing CDL active status columns in PostgreSQL...\n");

  const sql = postgres(databaseUrl);

  try {
    // Check current column types
    console.log("=== Checking current column types ===");
    
    const themeCol = await sql`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns
      WHERE table_name = 'cdl_themes' AND column_name = 'is_active'
    `;
    
    const cakeCol = await sql`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns
      WHERE table_name = 'cdl_cakes' AND column_name = 'is_active'
    `;
    
    const decorationCol = await sql`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns
      WHERE table_name = 'cdl_decorations' AND column_name = 'is_active'
    `;

    console.log("cdl_themes.is_active:", themeCol[0]?.data_type || "NOT FOUND");
    console.log("cdl_cakes.is_active:", cakeCol[0]?.data_type || "NOT FOUND");
    console.log("cdl_decorations.is_active:", decorationCol[0]?.data_type || "NOT FOUND");
    console.log("");

    // Check current data
    console.log("=== Checking current data ===");
    
    const themeData = await sql`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE is_active = true) as active_count,
        COUNT(*) FILTER (WHERE is_active = false) as inactive_count
      FROM cdl_themes
    `;
    
    const cakeData = await sql`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE is_active = true) as active_count,
        COUNT(*) FILTER (WHERE is_active = false) as inactive_count
      FROM cdl_cakes
    `;
    
    const decorationData = await sql`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE is_active = true) as active_count,
        COUNT(*) FILTER (WHERE is_active = false) as inactive_count
      FROM cdl_decorations
    `;

    console.log("Themes:", themeData[0]);
    console.log("Cakes:", cakeData[0]);
    console.log("Decorations:", decorationData[0]);
    console.log("");

    // If columns are integer type, convert to boolean
    if (themeCol[0]?.data_type === 'integer') {
      console.log("⚠️  cdl_themes.is_active is INTEGER, converting to BOOLEAN...");
      await sql`
        ALTER TABLE cdl_themes 
        ALTER COLUMN is_active TYPE boolean USING CASE WHEN is_active = 1 THEN true ELSE false END
      `;
      console.log("✅ Converted cdl_themes.is_active to BOOLEAN");
    } else if (themeCol[0]?.data_type === 'boolean') {
      console.log("✅ cdl_themes.is_active is already BOOLEAN");
    }

    if (cakeCol[0]?.data_type === 'integer') {
      console.log("⚠️  cdl_cakes.is_active is INTEGER, converting to BOOLEAN...");
      await sql`
        ALTER TABLE cdl_cakes 
        ALTER COLUMN is_active TYPE boolean USING CASE WHEN is_active = 1 THEN true ELSE false END
      `;
      console.log("✅ Converted cdl_cakes.is_active to BOOLEAN");
    } else if (cakeCol[0]?.data_type === 'boolean') {
      console.log("✅ cdl_cakes.is_active is already BOOLEAN");
    }

    if (decorationCol[0]?.data_type === 'integer') {
      console.log("⚠️  cdl_decorations.is_active is INTEGER, converting to BOOLEAN...");
      await sql`
        ALTER TABLE cdl_decorations 
        ALTER COLUMN is_active TYPE boolean USING CASE WHEN is_active = 1 THEN true ELSE false END
      `;
      console.log("✅ Converted cdl_decorations.is_active to BOOLEAN");
    } else if (decorationCol[0]?.data_type === 'boolean') {
      console.log("✅ cdl_decorations.is_active is already BOOLEAN");
    }

    console.log("\n=== Verification ===");
    
    // Verify the conversion
    const themeColAfter = await sql`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'cdl_themes' AND column_name = 'is_active'
    `;
    
    const cakeColAfter = await sql`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'cdl_cakes' AND column_name = 'is_active'
    `;
    
    const decorationColAfter = await sql`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'cdl_decorations' AND column_name = 'is_active'
    `;

    console.log("cdl_themes.is_active:", themeColAfter[0]?.data_type);
    console.log("cdl_cakes.is_active:", cakeColAfter[0]?.data_type);
    console.log("cdl_decorations.is_active:", decorationColAfter[0]?.data_type);

    // Test queries
    console.log("\n=== Testing queries ===");
    
    const activeThemes = await sql`
      SELECT COUNT(*) as count
      FROM cdl_themes
      WHERE is_active = true
    `;
    console.log(`Themes with is_active = true: ${activeThemes[0].count}`);

    const activeCakes = await sql`
      SELECT COUNT(*) as count
      FROM cdl_cakes
      WHERE is_active = true
    `;
    console.log(`Cakes with is_active = true: ${activeCakes[0].count}`);

    const activeDecorations = await sql`
      SELECT COUNT(*) as count
      FROM cdl_decorations
      WHERE is_active = true
    `;
    console.log(`Decorations with is_active = true: ${activeDecorations[0].count}`);

    console.log("\n✅ Database check and fix completed!");

  } catch (error) {
    console.error("❌ Error fixing database:", error);
    if (error.message) {
      console.error("Error message:", error.message);
    }
  } finally {
    await sql.end();
  }
}

fixActiveColumns().catch(console.error);

