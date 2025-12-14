import fetch from 'node-fetch';
import { config } from 'dotenv';

config();

const BASE_URL = 'http://localhost:5000';

async function testAuthenticationAndCDL() {
  console.log('🔐 Testing Authentication and CDL Endpoints...\n');

  try {
    // Step 1: Test dev login to create a session
    console.log('📋 Step 1: Attempting dev login...');

    const loginResponse = await fetch(`${BASE_URL}/api/dev-login`, {
      method: 'GET',
      redirect: 'manual' // Don't follow redirects automatically
    });

    console.log(`Login response status: ${loginResponse.status}`);
    console.log(`Login response headers:`, Object.fromEntries(loginResponse.headers.entries()));

    // Get cookies from the login response
    const cookies = loginResponse.headers.get('set-cookie') || '';
    console.log(`Received cookies: ${cookies}`);

    if (loginResponse.status === 302 || loginResponse.status === 200) {
      console.log('✅ Dev login successful');
    } else {
      console.log('❌ Dev login failed');
      return;
    }

    // Step 2: Test authenticated API call with session cookie
    console.log('\n📋 Step 2: Testing authenticated CDL submissions endpoint...');

    const submissionsResponse = await fetch(`${BASE_URL}/api/cdl/submissions`, {
      method: 'GET',
      headers: {
        'Cookie': cookies,
        'Content-Type': 'application/json'
      }
    });

    console.log(`Submissions API status: ${submissionsResponse.status}`);

    if (submissionsResponse.ok) {
      const submissions = await submissionsResponse.json();
      console.log('✅ CDL submissions API call successful!');
      console.log(`   Found ${submissions.length} submissions`);

      if (submissions.length > 0) {
        console.log('\n📋 Sample submission data:');
        const firstSubmission = submissions[0];
        console.log(`   - ID: ${firstSubmission.id}`);
        console.log(`   - Customer: ${firstSubmission.customerName}`);
        console.log(`   - Theme: ${firstSubmission.themeName || 'N/A'}`);
        console.log(`   - Amount: ₹${firstSubmission.finalAmountToPay}`);
        console.log(`   - Status: ${firstSubmission.paymentStatus}`);

        // Try to parse JSON fields
        if (firstSubmission.selectedCakes) {
          try {
            const cakes = JSON.parse(firstSubmission.selectedCakes);
            console.log(`   - Cakes: ${cakes.map(c => c.name).join(', ')}`);
          } catch (e) {
            console.log(`   - Cakes (raw): ${firstSubmission.selectedCakes}`);
          }
        }

        if (firstSubmission.selectedDecorations) {
          try {
            const decorations = JSON.parse(firstSubmission.selectedDecorations);
            console.log(`   - Decorations: ${decorations.map(d => d.name).join(', ')}`);
          } catch (e) {
            console.log(`   - Decorations (raw): ${firstSubmission.selectedDecorations}`);
          }
        }

        if (firstSubmission.customRequests) {
          console.log(`   - Custom Requests: ${firstSubmission.customRequests}`);
        }
      }
    } else {
      const errorText = await submissionsResponse.text();
      console.log('❌ CDL submissions API call failed:', errorText);
      return;
    }

    // Step 3: Test public CDL endpoint (should work without auth)
    console.log('\n📋 Step 3: Testing public CDL endpoint...');

    const CDL_TOKEN = 'quoAcDHsnzrgxvfNN9fNa'; // From our test data

    const publicResponse = await fetch(`${BASE_URL}/api/cdl/public/${CDL_TOKEN}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    console.log(`Public CDL API status: ${publicResponse.status}`);

    if (publicResponse.ok) {
      const cdlData = await publicResponse.json();
      console.log('✅ Public CDL endpoint working!');
      console.log(`   - Available themes: ${cdlData.themes?.length || 0}`);
      console.log(`   - Available cakes: ${cdlData.cakes?.length || 0}`);
      console.log(`   - Available decorations: ${cdlData.decorations?.length || 0}`);
      console.log(`   - Customer: ${cdlData.booking?.customerName || 'N/A'}`);
      console.log(`   - Total points: ${cdlData.points?.totalPoints || 0}`);

      if (cdlData.themes && cdlData.themes.length > 0) {
        console.log(`   - Sample theme: ${cdlData.themes[0].name} (₹${cdlData.themes[0].price})`);
      }
    } else {
      const errorText = await publicResponse.text();
      console.log('❌ Public CDL endpoint failed:', errorText);
    }

    // Step 4: Test payment update with authentication
    if (submissionsResponse.ok) {
      console.log('\n📋 Step 4: Testing payment status update...');

      const submissions = await submissionsResponse.json();
      if (submissions.length > 0) {
        const firstSubmission = submissions[0];

        const updateResponse = await fetch(`${BASE_URL}/api/cdl/submissions/${firstSubmission.id}/payment`, {
          method: 'PATCH',
          headers: {
            'Cookie': cookies,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            paymentStatus: 'completed',
            paymentMethod: 'cash',
            paymentId: 'TEST_CASH_' + Date.now()
          })
        });

        if (updateResponse.ok) {
          const updatedSubmission = await updateResponse.json();
          console.log('✅ Payment update successful!');
          console.log(`   - New status: ${updatedSubmission.paymentStatus || updatedSubmission.payment_status}`);
        } else {
          const errorText = await updateResponse.text();
          console.log('❌ Payment update failed:', errorText);
        }
      }
    }

    console.log('\n🎉 Authentication and CDL API tests completed!');

    console.log('\n📝 Summary:');
    console.log('✅ Dev authentication working');
    console.log('✅ CDL submissions API accessible with auth');
    console.log('✅ Session-based authentication functioning');

    console.log('\n💡 Next Steps:');
    console.log('1. Open your browser and visit: http://localhost:5000/api/dev-login');
    console.log('2. This will create an admin session');
    console.log('3. Then navigate to the Customer Orders page');
    console.log('4. You should now see the CDL submissions!');

  } catch (error) {
    console.error('❌ Test failed:', error);

    if (error.code === 'ECONNREFUSED') {
      console.log('\n🔧 Server is not running. Please start it with:');
      console.log('   npm run dev');
      console.log('\nThen run this test again.');
    }
  }
}

// Helper function to check server status
async function checkServerStatus() {
  try {
    const response = await fetch(`${BASE_URL}/api/health`);
    return response.ok;
  } catch (error) {
    // Try a basic endpoint if health doesn't exist
    try {
      const response = await fetch(BASE_URL);
      return true;
    } catch (innerError) {
      return false;
    }
  }
}

// Main execution
(async () => {
  const serverRunning = await checkServerStatus();

  if (!serverRunning) {
    console.log('❌ Server is not running on http://localhost:5000');
    console.log('\n🔧 Please start the server first:');
    console.log('   npm run dev');
    console.log('\nThen run this test again.');
    process.exit(1);
  }

  console.log('✅ Server is running!\n');

  await testAuthenticationAndCDL();

  console.log('\n🔗 Useful URLs:');
  console.log(`- Dev Login: ${BASE_URL}/api/dev-login`);
  console.log(`- Admin Panel: ${BASE_URL}`);
  console.log(`- Test CDL Link: ${BASE_URL}/cdl/quoAcDHsnzrgxvfNN9fNa`);

  process.exit(0);
})();
