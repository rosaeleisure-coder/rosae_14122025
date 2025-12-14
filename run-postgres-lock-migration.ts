#!/usr/bin/env ts-node

/**
 * PostgreSQL Migration: Add isLocked column to bookings table
 * 
 * This migration adds the isLocked field to prevent calendar sync
 * from overwriting manually edited bookings in PostgreSQL.
 * 
 * Usage:
 *   DATABASE_URL="postgresql://user:pass@host:port/db" npx ts-node run-postgres-lock-migration.ts
 */

import postgres from 'postgres';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('❌ ERROR: DATABASE_URL environment variable is not set');
  console.error('Please set DATABASE_URL in your environment or .env file');
  console.error('Example: DATABASE_URL="postgresql://user:password@host:port/database"');
  process.exit(1);
}

async function migratePostgreSQL() {
  console.log('🚀 Starting PostgreSQL migration: Add isLocked column to bookings');
  console.log('='.repeat(70));
  
  // Mask password in connection string for logging
  const maskedUrl = databaseUrl.replace(/:[^:@]*@/, ':***@');
  console.log(`📡 Connecting to: ${maskedUrl}`);
  
  const sql = postgres(databaseUrl);
  
  try {
    // Check if column already exists
    console.log('🔍 Checking if is_locked column exists...');
    const result = await sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'bookings' 
      AND column_name = 'is_locked'
    `;
    
    if (result.length > 0) {
      console.log('✅ Column is_locked already exists in bookings table');
      console.log('   No migration needed.');
      return;
    }

    console.log('🔄 Adding is_locked column to bookings table...');
    await sql`
      ALTER TABLE bookings 
      ADD COLUMN is_locked INTEGER NOT NULL DEFAULT 0
    `;
    
    console.log('✅ Migration completed successfully!');
    console.log('💡 The isLocked field will now prevent calendar sync from overwriting manually edited bookings.');
    
    // Verify the column was added
    const verify = await sql`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns 
      WHERE table_name = 'bookings' 
      AND column_name = 'is_locked'
    `;
    
    if (verify.length > 0) {
      console.log('\n📊 Column details:');
      console.log(`   Name: ${verify[0].column_name}`);
      console.log(`   Type: ${verify[0].data_type}`);
      console.log(`   Default: ${verify[0].column_default}`);
    }
    
  } catch (error: any) {
    console.error('\n❌ Migration failed:', error.message);
    if (error.code) {
      console.error(`   Error code: ${error.code}`);
    }
    throw error;
  } finally {
    await sql.end();
  }
}

async function main() {
  try {
    await migratePostgreSQL();
    console.log('\n✅ All done! You can now restart your server.');
    process.exit(0);
  } catch (error: any) {
    console.error('\n❌ Migration failed:', error.message);
    process.exit(1);
  }
}

main();

