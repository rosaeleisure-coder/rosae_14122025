import fetch from 'node-fetch';
import { config } from 'dotenv';

config();

const BASE_URL = 'http://localhost:5000';

async function finalCDLTest() {
  console.log('🔧 Final CDL System Test...\n');

  try {
    // Step 1: Create session by visiting dev-login
    console.log('📋 Step 1: Creating admin session...');

    const loginResponse = await fetch(`${BASE_URL}/api/dev-login`, {
      method: 'GET',
      redirect: 'manual'
    });

    console.log(`Login status: ${loginResponse.status}`);

    // Extract session cookie
    const cookies = loginResponse.headers.get('set-cookie');
    console.log(`Session cookie received: ${cookies ? 'Yes' : 'No'}`);

    if (!cookies) {
      console.log('❌ No session cookie received. Checking alternative login...');

      // Try alternative login approach
      const altLoginResponse = await fetch(`${BASE_URL}/api/dev-login`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        }
      });

      console.log(`Alternative login status: ${altLoginResponse.status}`);
    }

    // Step 2: Test CDL submissions endpoint with session
    console.log('\n📋 Step 2: Testing CDL submissions endpoint...');

    const headers = {
      'Content-Type': 'application/json'
    };

    if (cookies) {
      headers['Cookie'] = cookies;
    }

    const submissionsResponse = await fetch(`${BASE_URL}/api/cdl/submissions`, {
      method: 'GET',
      headers: headers
    });

    console.log(`Submissions API status: ${submissionsResponse.status}`);

    if (submissionsResponse.ok) {
      const submissions = await submissionsResponse.json();
      console.log('✅ CDL submissions API is working!');
      console.log(`📊 Found ${submissions.length} submissions`);

      if (submissions.length > 0) {
        console.log('\n📝 Sample submission:');
        const first = submissions[0];
        console.log(`   ID: ${first.id}`);
        console.log(`   Customer: ${first.customerName}`);
        console.log(`   Phone: ${first.customerPhone}`);
        console.log(`   Amount: ₹${first.finalAmountToPay}`);
        console.log(`   Status: ${first.paymentStatus}`);

        if (first.selectedCakes) {
          try {
            const cakes = JSON.parse(first.selectedCakes);
            console.log(`   Cakes: ${cakes.map(c => c.name).join(', ')}`);
          } catch (e) {
            console.log(`   Cakes: ${first.selectedCakes}`);
          }
        }

        if (first.selectedDecorations) {
          try {
            const decorations = JSON.parse(first.selectedDecorations);
            console.log(`   Decorations: ${decorations.map(d => d.name).join(', ')}`);
          } catch (e) {
            console.log(`   Decorations: ${first.selectedDecorations}`);
          }
        }

        if (first.customRequests) {
          console.log(`   Custom Requests: ${first.customRequests}`);
        }

        console.log('\n✅ The Customer Orders page should now display this data!');
      } else {
        console.log('❌ No submissions found. Run: node test-cdl-direct.js');
      }
    } else {
      const errorText = await submissionsResponse.text();
      console.log(`❌ API Error: ${errorText}`);

      if (submissionsResponse.status === 401) {
        console.log('\n🔐 Authentication Issue Detected');
        console.log('This means the session authentication is not working properly.');
        console.log('\nTo fix this, you need to:');
        console.log('1. Open your browser');
        console.log('2. Navigate to: http://localhost:5000/api/dev-login');
        console.log('3. Then go to the Customer Orders page');
        console.log('4. The browser will maintain the session automatically');
      }
    }

    // Step 3: Test direct database access
    console.log('\n📋 Step 3: Verifying database has submissions...');

    try {
      const { spawn } = await import('child_process');

      const dbCheck = spawn('node', ['debug-cdl-submissions.js'], {
        stdio: 'pipe',
        cwd: process.cwd()
      });

      let output = '';
      dbCheck.stdout.on('data', (data) => {
        output += data.toString();
      });

      await new Promise((resolve) => {
        dbCheck.on('close', () => {
          const submissionCount = output.match(/Total submissions: (\d+)/);
          if (submissionCount && submissionCount[1] !== '0') {
            console.log(`✅ Database has ${submissionCount[1]} submissions`);
          } else {
            console.log('❌ Database has no submissions');
          }
          resolve();
        });
      });
    } catch (dbError) {
      console.log('⚠️  Could not check database directly');
    }

    // Step 4: Final recommendations
    console.log('\n🎯 Final Status & Next Steps:');

    if (submissionsResponse.ok) {
      console.log('✅ CDL API is working correctly');
      console.log('✅ Customer selections are available');
      console.log('✅ Authentication is functional');
      console.log('\n📱 To see in Customer Orders page:');
      console.log('1. Open browser to: http://localhost:5000');
      console.log('2. Go to Decorations → Customer Orders tab');
      console.log('3. You should see all customer selections');
    } else {
      console.log('❌ CDL API has authentication issues');
      console.log('\n🔧 Browser-based Solution:');
      console.log('1. Open: http://localhost:5000/api/dev-login');
      console.log('2. Then: Navigate to Customer Orders page');
      console.log('3. The browser session will work properly');
    }

    console.log('\n🔗 Quick Links:');
    console.log(`- Admin Login: ${BASE_URL}/api/dev-login`);
    console.log(`- Main App: ${BASE_URL}`);
    console.log(`- Test CDL: ${BASE_URL}/cdl/quoAcDHsnzrgxvfNN9fNa`);

  } catch (error) {
    console.error('❌ Test failed:', error.message);

    if (error.code === 'ECONNREFUSED') {
      console.log('\n🚫 Server is not running!');
      console.log('Start it with: npm run dev');
    }
  }
}

// Run the test
finalCDLTest()
  .then(() => {
    console.log('\n🏁 Test completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Test suite failed:', error);
    process.exit(1);
  });
