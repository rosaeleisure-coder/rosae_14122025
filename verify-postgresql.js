import { config } from 'dotenv';
import pg from 'pg';

config();

const { Pool } = pg;

async function verifyPostgreSQLConfiguration() {
  console.log('🔍 Verifying PostgreSQL Configuration...\n');

  // Step 1: Check environment variables
  console.log('📋 Environment Variables:');
  console.log(`DATABASE_URL: ${process.env.DATABASE_URL ? 'Set' : 'NOT SET'}`);
  console.log(`NODE_ENV: ${process.env.NODE_ENV || 'undefined'}`);

  if (!process.env.DATABASE_URL) {
    console.log('\n❌ DATABASE_URL is not set!');
    console.log('\nTo fix this:');
    console.log('1. Create/update your .env file');
    console.log('2. Add: DATABASE_URL=postgresql://postgres:admin@localhost:5432/rosae_db');
    console.log('3. Restart your server');
    return false;
  }

  // Step 2: Parse DATABASE_URL
  const dbUrl = process.env.DATABASE_URL;
  console.log(`Database URL: ${dbUrl.replace(/:[^:@]*@/, ':***@')}`);

  // Step 3: Test PostgreSQL connection
  console.log('\n🔌 Testing PostgreSQL Connection...');

  try {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL
    });

    const client = await pool.connect();

    // Test basic connection
    const result = await client.query('SELECT NOW() as current_time, version() as postgres_version');
    console.log('✅ PostgreSQL connection successful!');
    console.log(`   Time: ${result.rows[0].current_time}`);
    console.log(`   Version: ${result.rows[0].postgres_version.split(' ').slice(0, 2).join(' ')}`);

    // Check if database exists and has tables
    const tablesResult = await client.query(`
      SELECT schemaname, tablename
      FROM pg_tables
      WHERE schemaname = 'public'
      ORDER BY tablename
    `);

    console.log(`\n📊 Found ${tablesResult.rows.length} tables in database:`);

    if (tablesResult.rows.length === 0) {
      console.log('❌ No tables found! Database needs to be set up.');
      console.log('\nTo fix this:');
      console.log('1. Run: node setup-database.js');
      console.log('2. Run: node populate-cdl-items.js');
    } else {
      // Show some key tables
      const keyTables = ['users', 'bookings', 'cdl_submissions', 'cdl_themes', 'cdl_cakes'];
      const foundTables = tablesResult.rows.map(row => row.tablename);

      console.log('Key tables status:');
      keyTables.forEach(table => {
        const exists = foundTables.includes(table);
        console.log(`   ${exists ? '✅' : '❌'} ${table}`);
      });

      // Check CDL data specifically
      if (foundTables.includes('cdl_submissions')) {
        const submissionsCount = await client.query('SELECT COUNT(*) FROM cdl_submissions');
        console.log(`\n📝 CDL Submissions: ${submissionsCount.rows[0].count} records`);

        if (submissionsCount.rows[0].count === '0') {
          console.log('❌ No CDL submissions found!');
          console.log('Run: node test-cdl-direct.js to create test data');
        } else {
          // Show sample submission data
          const sampleSubmission = await client.query(`
            SELECT customer_name, selected_cakes, final_amount_to_pay, payment_status
            FROM cdl_submissions
            LIMIT 1
          `);

          if (sampleSubmission.rows.length > 0) {
            const sample = sampleSubmission.rows[0];
            console.log('✅ Sample CDL submission found:');
            console.log(`   Customer: ${sample.customer_name}`);
            console.log(`   Amount: ₹${sample.final_amount_to_pay}`);
            console.log(`   Status: ${sample.payment_status}`);

            if (sample.selected_cakes) {
              try {
                const cakes = JSON.parse(sample.selected_cakes);
                console.log(`   Cakes: ${cakes.map(c => c.name).join(', ')}`);
              } catch (e) {
                console.log(`   Cakes: ${sample.selected_cakes}`);
              }
            }
          }
        }
      }
    }

    client.release();
    await pool.end();

    return true;

  } catch (error) {
    console.log('❌ PostgreSQL connection failed!');
    console.log(`Error: ${error.message}`);

    if (error.code === 'ECONNREFUSED') {
      console.log('\n🔧 PostgreSQL server is not running or not accessible.');
      console.log('Please check:');
      console.log('1. PostgreSQL service is running');
      console.log('2. Connection details are correct');
      console.log('3. Database "rosae_db" exists');
    } else if (error.code === 'ENOTFOUND') {
      console.log('\n🔧 Database host not found.');
      console.log('Check your DATABASE_URL host and port.');
    } else if (error.message.includes('authentication failed')) {
      console.log('\n🔧 Authentication failed.');
      console.log('Check your username/password in DATABASE_URL.');
    } else if (error.message.includes('database') && error.message.includes('does not exist')) {
      console.log('\n🔧 Database does not exist.');
      console.log('Create the "rosae_db" database first.');
    }

    return false;
  }
}

// Step 4: Check server configuration
async function checkServerConfig() {
  console.log('\n⚙️  Server Configuration Check:');

  // Simulate the server's database selection logic
  if (process.env.DATABASE_URL) {
    console.log('✅ Server will use PostgreSQL (DATABASE_URL is set)');
    console.log('   This is correct for your requirements!');
  } else {
    console.log('❌ Server will use SQLite (no DATABASE_URL)');
    console.log('   This is NOT what you want!');
  }
}

// Main execution
async function main() {
  console.log('🚀 PostgreSQL Verification Tool\n');

  const connectionOk = await verifyPostgreSQLConfiguration();
  await checkServerConfig();

  console.log('\n📋 Summary:');

  if (connectionOk && process.env.DATABASE_URL) {
    console.log('✅ PostgreSQL is properly configured');
    console.log('✅ Your server will use PostgreSQL');
    console.log('✅ Database connection is working');

    console.log('\n🎯 Next Steps:');
    console.log('1. Restart your server: npm run dev');
    console.log('2. Login: http://localhost:5000/api/dev-login');
    console.log('3. Check Customer Orders page');
    console.log('4. All data should now be from PostgreSQL');

  } else {
    console.log('❌ PostgreSQL configuration has issues');
    console.log('\n🔧 Fix Steps:');
    console.log('1. Ensure PostgreSQL is running');
    console.log('2. Set DATABASE_URL in .env file');
    console.log('3. Run: node setup-database.js');
    console.log('4. Run: node populate-cdl-items.js');
    console.log('5. Restart server and try again');
  }

  console.log('\n🔗 Useful Commands:');
  console.log('- Setup DB: node setup-database.js');
  console.log('- Add CDL data: node populate-cdl-items.js');
  console.log('- Test CDL: node test-cdl-direct.js');
  console.log('- Check submissions: node debug-cdl-submissions.js');
}

main().then(() => {
  process.exit(0);
}).catch(error => {
  console.error('\n💥 Verification failed:', error);
  process.exit(1);
});
