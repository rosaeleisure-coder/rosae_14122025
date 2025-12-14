import { config } from 'dotenv';
import pg from 'pg';
import fs from 'fs/promises';
import path from 'path';

config();

const { Pool } = pg;

async function runPostgreSQLMigration() {
  console.log('🚀 Starting PostgreSQL Migration...\n');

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
    const migrationPath = path.join(process.cwd(), 'create-all-postgresql-tables.sql');
    migrationSQL = await fs.readFile(migrationPath, 'utf8');
    console.log('✅ Migration file loaded successfully');
  } catch (error) {
    console.error('❌ Failed to read migration file:', error.message);
    console.log('Make sure create-all-postgresql-tables.sql exists in the current directory');
    process.exit(1);
  }

  // Connect to database
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL
  });

  try {
    const client = await pool.connect();
    console.log('🔌 Connected to PostgreSQL database');

    // Execute migration
    console.log('\n📊 Executing migration...');
    const startTime = Date.now();

    await client.query(migrationSQL);

    const duration = Date.now() - startTime;
    console.log(`✅ Migration completed successfully in ${duration}ms`);

    // Verify tables were created
    console.log('\n🔍 Verifying table creation...');
    const tablesResult = await client.query(`
      SELECT schemaname, tablename, tableowner
      FROM pg_tables
      WHERE schemaname = 'public'
      ORDER BY tablename
    `);

    console.log(`📋 Created ${tablesResult.rows.length} tables:`);

    // Group tables by category
    const systemTables = [];
    const cdlTables = [];
    const hrTables = [];
    const otherTables = [];

    tablesResult.rows.forEach(row => {
      const tableName = row.tablename;
      if (tableName.startsWith('cdl_')) {
        cdlTables.push(tableName);
      } else if (tableName.includes('payroll') || tableName.includes('employee') || tableName.includes('commission') || tableName.includes('overtime') || tableName.includes('payslip') || tableName.includes('leave')) {
        hrTables.push(tableName);
      } else if (['users', 'bookings', 'session', 'expenses', 'configurations'].includes(tableName)) {
        systemTables.push(tableName);
      } else {
        otherTables.push(tableName);
      }
    });

    console.log('\n📦 System Tables:');
    systemTables.forEach(table => console.log(`   ✅ ${table}`));

    console.log('\n🎯 CDL Feature Tables:');
    cdlTables.forEach(table => console.log(`   ✅ ${table}`));

    console.log('\n👥 HR/Payroll Tables:');
    hrTables.forEach(table => console.log(`   ✅ ${table}`));

    console.log('\n📊 Other Tables:');
    otherTables.forEach(table => console.log(`   ✅ ${table}`));

    // Check if data was inserted
    console.log('\n🔍 Verifying sample data...');

    // Check users
    const usersCount = await client.query('SELECT COUNT(*) FROM users');
    console.log(`👤 Users: ${usersCount.rows[0].count} records`);

    // Check CDL themes
    const themesCount = await client.query('SELECT COUNT(*) FROM cdl_themes');
    console.log(`🎨 CDL Themes: ${themesCount.rows[0].count} records`);

    // Check CDL cakes
    const cakesCount = await client.query('SELECT COUNT(*) FROM cdl_cakes');
    console.log(`🍰 CDL Cakes: ${cakesCount.rows[0].count} records`);

    // Check CDL decorations
    const decorationsCount = await client.query('SELECT COUNT(*) FROM cdl_decorations');
    console.log(`🎈 CDL Decorations: ${decorationsCount.rows[0].count} records`);

    // Check CDL coupons
    const couponsCount = await client.query('SELECT COUNT(*) FROM cdl_coupons');
    console.log(`🎫 CDL Coupons: ${couponsCount.rows[0].count} records`);

    // Check configurations
    const configCount = await client.query('SELECT COUNT(*) FROM configurations');
    console.log(`⚙️  Configurations: ${configCount.rows[0].count} records`);

    // Show sample CDL data
    if (parseInt(themesCount.rows[0].count) > 0) {
      console.log('\n🎨 Sample CDL Themes:');
      const sampleThemes = await client.query('SELECT name, price FROM cdl_themes ORDER BY name LIMIT 3');
      sampleThemes.rows.forEach(theme => {
        console.log(`   • ${theme.name} - ₹${theme.price}`);
      });
    }

    if (parseInt(cakesCount.rows[0].count) > 0) {
      console.log('\n🍰 Sample CDL Cakes:');
      const sampleCakes = await client.query('SELECT name, category, price FROM cdl_cakes ORDER BY name LIMIT 3');
      sampleCakes.rows.forEach(cake => {
        console.log(`   • ${cake.name} (${cake.category}) - ₹${cake.price}`);
      });
    }

    client.release();
    await pool.end();

    console.log('\n✅ Migration completed successfully!');
    console.log('\n🎯 Next Steps:');
    console.log('1. Restart your server: npm run dev');
    console.log('2. Login to admin: http://localhost:5000/api/dev-login');
    console.log('3. Check Customer Orders page for CDL data');
    console.log('4. Test CDL submission workflow');

  } catch (error) {
    console.error('❌ Migration failed:', error);

    if (error.code === 'ECONNREFUSED') {
      console.log('\n🔧 PostgreSQL server is not running or not accessible.');
      console.log('Please check:');
      console.log('1. PostgreSQL service is running');
      console.log('2. Connection details are correct');
      console.log('3. Database exists');
    } else if (error.code === '42P07') {
      console.log('\n⚠️  Tables already exist.');
      console.log('This is normal if you\'ve run this migration before.');
      console.log('To recreate tables, uncomment the DROP statements in the SQL file.');
    } else if (error.message.includes('permission denied')) {
      console.log('\n🔧 Permission denied.');
      console.log('Make sure your database user has sufficient privileges.');
    } else {
      console.log('\n💥 Unexpected error occurred.');
      console.log('Check the error details above for more information.');
    }

    await pool.end();
    process.exit(1);
  }
}

// Execute migration
runPostgreSQLMigration().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
