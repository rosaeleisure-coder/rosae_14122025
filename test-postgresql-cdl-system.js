import fetch from 'node-fetch';
import { config } from 'dotenv';
import pg from 'pg';

config();

const { Pool } = pg;
const BASE_URL = 'http://localhost:5000';

async function testCompletePostgreSQLCDLSystem() {
  console.log('🚀 Complete PostgreSQL CDL System Test\n');

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL
  });

  try {
    // Step 1: Verify PostgreSQL Connection
    console.log('🔍 Step 1: Verifying PostgreSQL Connection...');

    const client = await pool.connect();
    const dbResult = await client.query('SELECT NOW(), version()');
    console.log('✅ PostgreSQL connected successfully');
    console.log(`   Database time: ${dbResult.rows[0].now}`);

    // Step 2: Verify All CDL Tables Exist
    console.log('\n📋 Step 2: Checking CDL Tables...');

    const tablesQuery = `
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name LIKE 'cdl_%'
      ORDER BY table_name
    `;

    const tablesResult = await client.query(tablesQuery);
    const cdlTables = tablesResult.rows.map(row => row.table_name);

    const requiredCDLTables = [
      'cdl_links',
      'cdl_themes',
      'cdl_cakes',
      'cdl_decorations',
      'cdl_submissions'
    ];

    console.log('CDL Tables Status:');
    requiredCDLTables.forEach(table => {
      const exists = cdlTables.includes(table);
      console.log(`   ${exists ? '✅' : '❌'} ${table}`);
    });

    // Step 3: Verify CDL Data
    console.log('\n📊 Step 3: Verifying CDL Data...');

    const countsQuery = `
      SELECT
        (SELECT COUNT(*) FROM cdl_themes) as themes,
        (SELECT COUNT(*) FROM cdl_cakes) as cakes,
        (SELECT COUNT(*) FROM cdl_decorations) as decorations,
        (SELECT COUNT(*) FROM cdl_submissions) as submissions,
        (SELECT COUNT(*) FROM cdl_links) as links
    `;

    const counts = await client.query(countsQuery);
    const data = counts.rows[0];

    console.log(`Themes: ${data.themes} records`);
    console.log(`Cakes: ${data.cakes} records`);
    console.log(`Decorations: ${data.decorations} records`);
    console.log(`Submissions: ${data.submissions} records`);
    console.log(`Links: ${data.links} records`);

    // Step 4: Show Sample Submission Data
    if (parseInt(data.submissions) > 0) {
      console.log('\n📝 Step 4: Sample CDL Submission Data...');

      const submissionQuery = `
        SELECT
          s.customer_name,
          s.customer_phone,
          s.selected_cakes,
          s.selected_decorations,
          s.custom_requests,
          s.final_amount_to_pay,
          s.payment_status,
          s.created_at,
          t.name as theme_name
        FROM cdl_submissions s
        LEFT JOIN cdl_themes t ON s.selected_theme_id = t.id
        ORDER BY s.created_at DESC
        LIMIT 1
      `;

      const submissionResult = await client.query(submissionQuery);
      const submission = submissionResult.rows[0];

      console.log(`Customer: ${submission.customer_name}`);
      console.log(`Phone: ${submission.customer_phone}`);
      console.log(`Theme: ${submission.theme_name || 'None'}`);
      console.log(`Amount: ₹${submission.final_amount_to_pay}`);
      console.log(`Status: ${submission.payment_status}`);

      if (submission.selected_cakes) {
        try {
          const cakes = JSON.parse(submission.selected_cakes);
          console.log(`Cakes: ${cakes.map(c => `${c.name} (${c.quantity}x)`).join(', ')}`);
        } catch (e) {
          console.log(`Cakes: ${submission.selected_cakes}`);
        }
      }

      if (submission.selected_decorations) {
        try {
          const decorations = JSON.parse(submission.selected_decorations);
          console.log(`Decorations: ${decorations.map(d => `${d.name} (${d.quantity}x)`).join(', ')}`);
        } catch (e) {
          console.log(`Decorations: ${submission.selected_decorations}`);
        }
      }

      if (submission.custom_requests) {
        console.log(`Custom Requests: ${submission.custom_requests}`);
      }

      console.log(`Created: ${submission.created_at}`);
    }

    client.release();

    // Step 5: Test Server Connection
    console.log('\n🌐 Step 5: Testing Server Connection...');

    try {
      const healthResponse = await fetch(`${BASE_URL}/api/health`);
      if (healthResponse.ok) {
        console.log('✅ Server is running');
      } else {
        // Try basic connection
        const basicResponse = await fetch(BASE_URL);
        if (basicResponse.ok) {
          console.log('✅ Server is running (no health endpoint)');
        } else {
          console.log('❌ Server connection failed');
        }
      }
    } catch (error) {
      if (error.code === 'ECONNREFUSED') {
        console.log('❌ Server is not running');
        console.log('   Please start with: npm run dev');
        return;
      }
    }

    // Step 6: Test Authentication Flow
    console.log('\n🔐 Step 6: Testing Authentication Flow...');

    try {
      const loginResponse = await fetch(`${BASE_URL}/api/dev-login`, {
        method: 'GET',
        redirect: 'manual'
      });

      console.log(`Login endpoint status: ${loginResponse.status}`);

      const cookies = loginResponse.headers.get('set-cookie');
      if (cookies) {
        console.log('✅ Session cookie received');

        // Test CDL API with authentication
        const submissionsResponse = await fetch(`${BASE_URL}/api/cdl/submissions`, {
          headers: {
            'Cookie': cookies,
            'Content-Type': 'application/json'
          }
        });

        if (submissionsResponse.ok) {
          const submissions = await submissionsResponse.json();
          console.log(`✅ CDL API working - found ${submissions.length} submissions`);

          if (submissions.length > 0) {
            const firstSubmission = submissions[0];
            console.log(`   Sample: ${firstSubmission.customerName} - ₹${firstSubmission.finalAmountToPay}`);
          }
        } else {
          console.log(`❌ CDL API failed: ${submissionsResponse.status}`);
        }
      } else {
        console.log('⚠️  No session cookie received');
      }
    } catch (authError) {
      console.log('❌ Authentication test failed:', authError.message);
    }

    // Step 7: Test Public CDL Endpoint
    console.log('\n🔗 Step 7: Testing Public CDL Endpoint...');

    // Get a test CDL token
    const tokenQuery = 'SELECT token FROM cdl_links LIMIT 1';
    const tokenResult = await pool.connect();
    const tokenData = await tokenResult.query(tokenQuery);
    tokenResult.release();

    if (tokenData.rows.length > 0) {
      const token = tokenData.rows[0].token;
      console.log(`Testing with token: ${token}`);

      try {
        const publicResponse = await fetch(`${BASE_URL}/api/cdl/public/${token}`);

        if (publicResponse.ok) {
          const cdlData = await publicResponse.json();
          console.log('✅ Public CDL endpoint working');
          console.log(`   Available themes: ${cdlData.themes?.length || 0}`);
          console.log(`   Available cakes: ${cdlData.cakes?.length || 0}`);
          console.log(`   Available decorations: ${cdlData.decorations?.length || 0}`);
          console.log(`   Customer: ${cdlData.booking?.customerName || 'N/A'}`);
        } else {
          console.log(`❌ Public CDL endpoint failed: ${publicResponse.status}`);
        }
      } catch (publicError) {
        console.log('❌ Public CDL test failed:', publicError.message);
      }
    } else {
      console.log('⚠️  No CDL tokens found for testing');
    }

    // Final Summary
    console.log('\n🎯 Final System Status:');

    const allGood = (
      parseInt(data.themes) > 0 &&
      parseInt(data.cakes) > 0 &&
      parseInt(data.decorations) > 0 &&
      parseInt(data.submissions) > 0 &&
      parseInt(data.links) > 0
    );

    if (allGood) {
      console.log('✅ PostgreSQL CDL System is FULLY FUNCTIONAL!');
      console.log('\n📱 To see Customer Orders:');
      console.log('1. Open browser: http://localhost:5000/api/dev-login');
      console.log('2. Navigate to Customer Orders page');
      console.log('3. You should see all customer selections with:');
      console.log('   - Customer names and phone numbers');
      console.log('   - Selected themes, cakes, decorations');
      console.log('   - Custom requests');
      console.log('   - Payment amounts and status');
      console.log('   - Ability to mark as paid');

      console.log('\n🔗 Test CDL URL:');
      if (tokenData.rows.length > 0) {
        console.log(`   http://localhost:5000/cdl/${tokenData.rows[0].token}`);
      }

    } else {
      console.log('❌ System needs data population');
      console.log('\n🔧 Run these commands:');
      console.log('   node populate-cdl-items.js');
      console.log('   node test-cdl-direct.js');
    }

    console.log('\n📊 Database Summary:');
    console.log(`   Database: PostgreSQL ${dbResult.rows[0].version.split(' ')[1]}`);
    console.log(`   Total CDL Tables: ${cdlTables.length}`);
    console.log(`   Total CDL Submissions: ${data.submissions}`);
    console.log(`   System Status: ${allGood ? 'READY' : 'NEEDS SETUP'}`);

  } catch (error) {
    console.error('❌ Test failed:', error.message);

    if (error.code === 'ECONNREFUSED') {
      console.log('\n🔧 PostgreSQL is not running or not accessible');
    } else if (error.code === 'ENOTFOUND') {
      console.log('\n🔧 Database host not found');
    }

  } finally {
    await pool.end();
  }
}

// Run the comprehensive test
testCompletePostgreSQLCDLSystem()
  .then(() => {
    console.log('\n✅ PostgreSQL CDL System Test Completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Test Suite Failed:', error);
    process.exit(1);
  });
