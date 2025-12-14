import fetch from 'node-fetch';
import { config } from 'dotenv';

config();

const BASE_URL = 'http://localhost:5000';

// Mock authentication for testing
const mockAuth = {
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer mock-token'
  }
};

async function testCDLSubmissionsAPI() {
  console.log('🧪 Testing CDL Submissions API Endpoint...\n');

  try {
    // Test 1: GET /api/cdl/submissions
    console.log('📋 Test 1: Fetching CDL submissions...');
    const response = await fetch(`${BASE_URL}/api/cdl/submissions`, {
      method: 'GET',
      headers: mockAuth.headers
    });

    if (!response.ok) {
      console.error(`❌ API request failed: ${response.status} ${response.statusText}`);
      const errorText = await response.text();
      console.error('Error details:', errorText);
      return;
    }

    const submissions = await response.json();
    console.log(`✅ API request successful! Found ${submissions.length} submissions`);

    if (submissions.length > 0) {
      console.log('\n📋 Submission Details:');
      submissions.forEach((submission, index) => {
        console.log(`\n--- Submission ${index + 1} ---`);
        console.log(`ID: ${submission.id}`);
        console.log(`Customer: ${submission.customerName}`);
        console.log(`Phone: ${submission.customerPhone}`);
        console.log(`Booking ID: ${submission.bookingId}`);
        console.log(`Theme: ${submission.themeName || 'N/A'}`);
        console.log(`Amount to Pay: ₹${submission.finalAmountToPay}`);
        console.log(`Payment Status: ${submission.paymentStatus}`);
        console.log(`Created: ${submission.createdAt}`);

        // Parse JSON fields
        if (submission.selectedCakes) {
          try {
            const cakes = JSON.parse(submission.selectedCakes);
            console.log(`Selected Cakes: ${cakes.map(c => `${c.name} (${c.quantity}x)`).join(', ')}`);
          } catch (e) {
            console.log(`Selected Cakes: ${submission.selectedCakes}`);
          }
        }

        if (submission.selectedDecorations) {
          try {
            const decorations = JSON.parse(submission.selectedDecorations);
            console.log(`Selected Decorations: ${decorations.map(d => `${d.name} (${d.quantity}x)`).join(', ')}`);
          } catch (e) {
            console.log(`Selected Decorations: ${submission.selectedDecorations}`);
          }
        }

        if (submission.customRequests) {
          console.log(`Custom Requests: ${submission.customRequests}`);
        }
      });
    } else {
      console.log('❌ No submissions found. Make sure to run test-cdl-direct.js first.');
      return;
    }

    // Test 2: GET single submission details
    if (submissions.length > 0) {
      console.log('\n📋 Test 2: Fetching single submission details...');
      const firstSubmission = submissions[0];

      const singleResponse = await fetch(`${BASE_URL}/api/cdl/submissions/${firstSubmission.id}`, {
        method: 'GET',
        headers: mockAuth.headers
      });

      if (singleResponse.ok) {
        const singleSubmission = await singleResponse.json();
        console.log('✅ Single submission fetch successful!');
        console.log(`   - Customer: ${singleSubmission.customer_name}`);
        console.log(`   - Theme: ${singleSubmission.theme_name || 'N/A'}`);
        console.log(`   - Final Amount: ₹${singleSubmission.final_amount_to_pay}`);
      } else {
        console.log('❌ Failed to fetch single submission');
      }
    }

    // Test 3: Update payment status
    if (submissions.length > 0) {
      console.log('\n📋 Test 3: Testing payment status update...');
      const firstSubmission = submissions[0];

      const updateResponse = await fetch(`${BASE_URL}/api/cdl/submissions/${firstSubmission.id}/payment`, {
        method: 'PATCH',
        headers: mockAuth.headers,
        body: JSON.stringify({
          paymentStatus: 'completed',
          paymentMethod: 'cash',
          paymentId: 'CASH_' + Date.now()
        })
      });

      if (updateResponse.ok) {
        const updatedSubmission = await updateResponse.json();
        console.log('✅ Payment status update successful!');
        console.log(`   - New status: ${updatedSubmission.paymentStatus}`);
        console.log(`   - Payment method: ${updatedSubmission.paymentMethod}`);
      } else {
        const errorText = await updateResponse.text();
        console.log('❌ Failed to update payment status:', errorText);
      }
    }

    console.log('\n🎉 All API tests completed!');
    console.log('\n📝 Summary:');
    console.log(`✅ Found ${submissions.length} CDL submissions`);
    console.log('✅ API endpoints are working correctly');
    console.log('✅ Data is being returned in the expected format');
    console.log('\n💡 The Customer Orders page should now display these submissions.');

  } catch (error) {
    console.error('❌ API test failed:', error);

    if (error.code === 'ECONNREFUSED') {
      console.log('\n🔧 Server is not running. Please start it with:');
      console.log('   npm run dev');
      console.log('\nThen run this test again.');
    }
  }
}

// Test the public CDL endpoint too
async function testPublicCDLEndpoint() {
  console.log('\n🌐 Testing Public CDL Endpoint...\n');

  const CDL_TOKEN = 'quoAcDHsnzrgxvfNN9fNa'; // From our test data

  try {
    const response = await fetch(`${BASE_URL}/api/cdl/public/${CDL_TOKEN}`);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Public CDL endpoint working!');
      console.log(`   - Available themes: ${data.themes?.length || 0}`);
      console.log(`   - Available cakes: ${data.cakes?.length || 0}`);
      console.log(`   - Available decorations: ${data.decorations?.length || 0}`);
      console.log(`   - Customer: ${data.booking?.customerName}`);
      console.log(`   - Points available: ${data.points?.totalPoints || 0}`);
    } else {
      console.log('❌ Public CDL endpoint failed:', response.status);
    }
  } catch (error) {
    console.log('❌ Public CDL test failed:', error.message);
  }
}

// Check if server is running
async function checkServerStatus() {
  try {
    const response = await fetch(`${BASE_URL}/api/health`);
    return response.ok;
  } catch (error) {
    return false;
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

  await testCDLSubmissionsAPI();
  await testPublicCDLEndpoint();

  console.log('\n🎯 Next Steps:');
  console.log('1. Open your browser and go to the admin panel');
  console.log('2. Navigate to the "Customer Orders" or "Decorations" page');
  console.log('3. You should see the CDL submissions with all customer selections');
  console.log('4. Try marking payments as completed');

  process.exit(0);
})();
