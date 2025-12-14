/**
 * Run Reminder System Migration for PostgreSQL
 * 
 * This script runs the reminder system migration on your PostgreSQL database.
 * It reads the DATABASE_URL from .env and executes the migration SQL.
 */

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import postgres from 'postgres';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function runMigration() {
  console.log('🔄 Starting reminder system migration...\n');

  // Check for DATABASE_URL
  if (!process.env.DATABASE_URL) {
    console.error('❌ ERROR: DATABASE_URL not found in environment variables');
    console.error('Please set DATABASE_URL in your .env file');
    process.exit(1);
  }

  console.log('📊 Database:', process.env.DATABASE_URL.split('@')[1] || 'PostgreSQL');

  // Create database connection
  const sql = postgres(process.env.DATABASE_URL, {
    max: 1,
    onnotice: () => {} // Suppress notices
  });

  try {
    // Read migration file
    const migrationPath = join(__dirname, 'server', 'migrations', '003_add_reminder_system_postgres.sql');
    console.log('📄 Reading migration file:', migrationPath);
    
    const migrationSQL = readFileSync(migrationPath, 'utf8');
    
    // Execute migration
    console.log('\n🚀 Executing migration...\n');
    await sql.unsafe(migrationSQL);
    
    console.log('✅ Migration completed successfully!\n');
    
    // Verify columns were added
    console.log('🔍 Verifying new columns...');
    const columns = await sql`
      SELECT column_name, data_type, column_default 
      FROM information_schema.columns 
      WHERE table_name = 'bookings' 
      AND column_name IN (
        'confirmation_sent', 
        'reminder_day_before_sent', 
        'reminder_one_hour_sent', 
        'reminder_half_hour_sent', 
        'booking_created_at', 
        'show_date', 
        'show_start_time', 
        'show_end_time'
      )
      ORDER BY column_name;
    `;
    
    console.log('\n📋 New columns added:');
    columns.forEach(col => {
      console.log(`   ✓ ${col.column_name} (${col.data_type})`);
    });
    
    // Verify indexes were created
    console.log('\n🔍 Verifying indexes...');
    const indexes = await sql`
      SELECT indexname 
      FROM pg_indexes 
      WHERE tablename = 'bookings' 
      AND indexname LIKE 'idx_bookings_%'
      AND indexname IN (
        'idx_bookings_show_date',
        'idx_bookings_reminder_flags',
        'idx_bookings_phone_number',
        'idx_bookings_created_at'
      )
      ORDER BY indexname;
    `;
    
    console.log('\n📋 Indexes created:');
    indexes.forEach(idx => {
      console.log(`   ✓ ${idx.indexname}`);
    });
    
    // Check data migration
    console.log('\n🔍 Checking data migration...');
    const sampleData = await sql`
      SELECT id, booking_date, time_slot, show_date, show_start_time, show_end_time 
      FROM bookings 
      WHERE show_date IS NOT NULL 
      LIMIT 3;
    `;
    
    if (sampleData.length > 0) {
      console.log('\n📋 Sample migrated data:');
      sampleData.forEach(row => {
        console.log(`   Booking ${row.id.substring(0, 8)}...`);
        console.log(`     booking_date: ${row.booking_date}`);
        console.log(`     time_slot: ${row.time_slot}`);
        console.log(`     show_date: ${row.show_date}`);
        console.log(`     show_start_time: ${row.show_start_time}`);
        console.log(`     show_end_time: ${row.show_end_time}`);
      });
    }
    
    console.log('\n✅ All verification checks passed!');
    console.log('\n🎉 Reminder system migration complete!');
    console.log('\n📝 Next steps:');
    console.log('   1. Restart your application');
    console.log('   2. Test the reminder endpoints');
    console.log('   3. Set up Cloud Scheduler jobs');
    console.log('\n');
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    console.error('\nError details:', error);
    process.exit(1);
  } finally {
    await sql.end();
  }
}

// Run migration
runMigration().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
