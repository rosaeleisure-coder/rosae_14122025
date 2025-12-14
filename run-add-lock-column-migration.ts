#!/usr/bin/env ts-node

/**
 * Migration: Add isLocked column to bookings table
 * 
 * This migration adds the isLocked field to prevent calendar sync
 * from overwriting manually edited bookings.
 */

import Database from 'better-sqlite3';
import postgres from 'postgres';
import * as fs from 'fs';
import * as path from 'path';

const isProduction = process.env.NODE_ENV === 'production';
const databaseUrl = process.env.DATABASE_URL;

async function migrateSQLite() {
  const dbPath = path.join(process.cwd(), 'rosae.db');
  
  if (!fs.existsSync(dbPath)) {
    console.log('⚠️  SQLite database not found, skipping SQLite migration');
    return;
  }

  const db = new Database(dbPath);
  
  try {
    // Check if column already exists
    const tableInfo = db.prepare("PRAGMA table_info(bookings)").all() as any[];
    const hasColumn = tableInfo.some(col => col.name === 'is_locked');
    
    if (hasColumn) {
      console.log('✅ SQLite: is_locked column already exists');
      return;
    }

    console.log('🔄 SQLite: Adding is_locked column to bookings table...');
    db.exec(`
      ALTER TABLE bookings 
      ADD COLUMN is_locked INTEGER NOT NULL DEFAULT 0
    `);
    
    console.log('✅ SQLite: Migration completed successfully');
  } catch (error: any) {
    console.error('❌ SQLite migration failed:', error.message);
    throw error;
  } finally {
    db.close();
  }
}

async function migratePostgreSQL() {
  if (!databaseUrl) {
    console.log('⚠️  DATABASE_URL not set, skipping PostgreSQL migration');
    console.log('   To run PostgreSQL migration, set DATABASE_URL environment variable');
    console.log('   Or use: npx ts-node run-postgres-lock-migration.ts');
    return;
  }

  // Mask password in connection string for logging
  const maskedUrl = databaseUrl.replace(/:[^:@]*@/, ':***@');
  console.log(`📡 PostgreSQL: Connecting to ${maskedUrl}`);

  const sql = postgres(databaseUrl);
  
  try {
    // Check if column already exists
    const result = await sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'bookings' 
      AND column_name = 'is_locked'
    `;
    
    if (result.length > 0) {
      console.log('✅ PostgreSQL: is_locked column already exists');
      return;
    }

    console.log('🔄 PostgreSQL: Adding is_locked column to bookings table...');
    // PostgreSQL uses INTEGER for boolean in this schema (0/1)
    await sql`
      ALTER TABLE bookings 
      ADD COLUMN is_locked INTEGER NOT NULL DEFAULT 0
    `;
    
    console.log('✅ PostgreSQL: Migration completed successfully');
    
    // Verify the column was added
    const verify = await sql`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns 
      WHERE table_name = 'bookings' 
      AND column_name = 'is_locked'
    `;
    
    if (verify.length > 0) {
      console.log('   Column verified:', verify[0]);
    }
  } catch (error: any) {
    console.error('❌ PostgreSQL migration failed:', error.message);
    if (error.code) {
      console.error(`   Error code: ${error.code}`);
    }
    throw error;
  } finally {
    await sql.end();
  }
}

async function main() {
  console.log('🚀 Starting migration: Add isLocked column to bookings');
  console.log('='.repeat(60));
  
  try {
    // Migrate SQLite (development)
    await migrateSQLite();
    
    // Migrate PostgreSQL (if DATABASE_URL is set)
    if (databaseUrl) {
      await migratePostgreSQL();
    } else {
      console.log('ℹ️  DATABASE_URL not set, skipping PostgreSQL migration');
    }
    
    console.log('\n✅ All migrations completed successfully!');
    console.log('💡 The isLocked field will now prevent calendar sync from overwriting manually edited bookings.');
  } catch (error: any) {
    console.error('\n❌ Migration failed:', error.message);
    process.exit(1);
  }
}

main();

