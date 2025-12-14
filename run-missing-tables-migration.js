import { config } from 'dotenv';
import pg from 'pg';
import fs from 'fs/promises';
import path from 'path';

config();

const { Pool } = pg;

async function runMissingTablesMigration() {
  console.log('🚀 Starting Missing PostgreSQL Tables Migration...\n');

  // Check environment
  if (!process.env.DATABASE_URL) {
    console.log('❌ DATABASE_URL is not set!');
    console.log('Please set your DATABASE_URL environment variable.');
    process.exit(1);
  }

  console.log('📋 Configuration:');
  console.log(`DATABASE_URL: ${process.env.DATABASE_URL.replace(/:[^:@]*@/, ':***@')}`);

  // Read migration file
  let migrationSQL;
  try {
    const migrationPath = path.join(process.cwd(), 'create-missing-postgresql-tables.sql');
    migrationSQL = await fs.readFile(migrationPath, 'utf8');
    console.log('✅ Missing tables migration file loaded successfully');
  } catch (error) {
    console.error('❌ Failed to read migration file:', error.message);
    console.log('Make sure create-missing-postgresql-tables.sql exists in the current directory');
    process.exit(1);
  }

  // Connect to database
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL
  });

  try {
    const client = await pool.connect();
    console.log('🔌 Connected to PostgreSQL database');

    // Check current state
    console.log('\n🔍 Checking current database state...');

    const existingTablesResult = await client.query(`
      SELECT tablename FROM pg_tables WHERE schemaname = 'public'
      AND tablename LIKE 'cdl_%'
      ORDER BY tablename
    `);

    console.log('📋 Existing CDL tables:');
    const existingTables = existingTablesResult.rows.map(row => row.tablename);
    existingTables.forEach(table => console.log(`   ✅ ${table}`));

    const expectedTables = ['cdl_links', 'cdl_themes', 'cdl_cakes', 'cdl_decorations', 'cdl_submissions', 'cdl_coupons', 'cdl_coupon_usage', 'cdl_testimonials', 'cdl_gallery'];
    const missingTables = expectedTables.filter(table => !existingTables.includes(table));

    if (missingTables.length > 0) {
      console.log('\n⚠️  Missing CDL tables:');
      missingTables.forEach(table => console.log(`   • ${table}`));
    } else {
      console.log('\n✅ All expected CDL tables are present');
    }

    // Execute migration
    console.log('\n📊 Executing migration...');
    const startTime = Date.now();

    await client.query(migrationSQL);

    const duration = Date.now() - startTime;
    console.log(`✅ Migration completed successfully in ${duration}ms`);

    // Verify what was created/updated
    console.log('\n🔍 Verifying migration results...');

    const newTablesResult = await client.query(`
      SELECT tablename FROM pg_tables WHERE schemaname = 'public'
      AND tablename LIKE 'cdl_%'
      ORDER BY tablename
    `);

    const newTables = newTablesResult.rows.map(row => row.tablename);
    const createdTables = newTables.filter(table => !existingTables.includes(table));

    if (createdTables.length > 0) {
      console.log('🆕 Newly created tables:');
      createdTables.forEach(table => console.log(`   ✅ ${table}`));
    }

    // Check extensions
    console.log('\n🔧 Checking extensions...');
    const extensionResult = await client.query(`
      SELECT extname FROM pg_extension WHERE extname = 'uuid-ossp'
    `);

    if (extensionResult.rows.length > 0) {
      console.log('✅ uuid-ossp extension is installed');
    } else {
      console.log('❌ uuid-ossp extension is NOT installed');
    }

    // Check data in new tables
    console.log('\n📊 Checking sample data...');

    const dataChecks = [
      { table: 'cdl_coupons', description: 'CDL Coupons' },
      { table: 'cdl_testimonials', description: 'CDL Testimonials' },
      { table: 'cdl_gallery', description: 'CDL Gallery' }
    ];

    for (const check of dataChecks) {
      if (newTables.includes(check.table)) {
        try {
          const count = await client.query(`SELECT COUNT(*) FROM ${check.table}`);
          console.log(`   ${check.description}: ${count.rows[0].count} records`);

          // Show sample data for coupons
          if (check.table === 'cdl_coupons' && parseInt(count.rows[0].count) > 0) {
            const sample = await client.query(`SELECT code, discount_type, discount_value FROM ${check.table} LIMIT 2`);
            sample.rows.forEach(row => {
              console.log(`      → ${row.code} (${row.discount_type}: ${row.discount_value})`);
            });
          }
        } catch (error) {
          console.log(`   ❌ ${check.description}: Error checking - ${error.message}`);
        }
      }
    }

    // Check indexes
    console.log('\n🔍 Checking indexes...');
    const indexResult = await client.query(`
      SELECT indexname FROM pg_indexes
      WHERE schemaname = 'public'
      AND indexname LIKE 'idx_cdl_%'
      ORDER BY indexname
    `);

    console.log(`📋 CDL indexes: ${indexResult.rows.length}`);
    indexResult.rows.forEach(row => console.log(`   • ${row.indexname}`));

    // Final verification
    console.log('\n✅ Final verification...');
    const finalCount = await client.query(`
      SELECT COUNT(*) FROM pg_tables WHERE schemaname = 'public' AND tablename LIKE 'cdl_%'
    `);

    console.log(`📊 Total CDL tables: ${finalCount.rows[0].count}`);

    client.release();
    await pool.end();

    console.log('\n🎉 Missing tables migration completed successfully!');
    console.log('\n🎯 Next Steps:');
    console.log('1. Run verification: npm run db:verify');
    console.log('2. Restart your server: npm run dev');
    console.log('3. Test CDL workflow: npm run cdl:test');
    console.log('4. Check admin dashboard for complete CDL data');

  } catch (error) {
    console.error('❌ Migration failed:', error);

    if (error.code === 'ECONNREFUSED') {
      console.log('\n🔧 PostgreSQL server is not running or not accessible.');
      console.log('Please check:');
      console.log('1. PostgreSQL service is running');
      console.log('2. Connection details are correct');
      console.log('3. Database exists');
    } else if (error.code === '42P07') {
      console.log('\n⚠️  Some objects already exist.');
      console.log('This is normal - the migration only adds missing components.');
    } else if (error.code === '42704') {
      console.log('\n⚠️  Some referenced objects may not exist.');
      console.log('Make sure core tables (users, bookings) exist first.');
    } else if (error.message.includes('permission denied')) {
      console.log('\n🔧 Permission denied.');
      console.log('Make sure your database user has sufficient privileges.');
    } else {
      console.log('\n💥 Unexpected error occurred.');
      console.log('Check the error details above for more information.');
      console.log(`Error code: ${error.code}`);
      console.log(`Error message: ${error.message}`);
    }

    await pool.end();
    process.exit(1);
  }
}

// Execute migration
runMissingTablesMigration().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
