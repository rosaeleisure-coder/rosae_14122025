/**
 * Test Script: CDL Submission Fix Verification
 *
 * This script tests the CDL submission endpoint to verify that the UUID generation fix works.
 * Run this after starting the server to verify the fix.
 *
 * Usage: node test-cdl-submission-fix.js
 */

import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:5000';

// Colors for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// Test 1: Create a CDL link
async function testCreateCDLLink() {
  log('\n📝 Test 1: Creating CDL Link...', 'blue');

  try {
    // First, we need to authenticate
    const loginResponse = await fetch(`${BASE_URL}/api/dev-login`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (!loginResponse.ok) {
      log('❌ Failed to authenticate', 'red');
      return null;
    }

    const cookies = loginResponse.headers.get('set-cookie');

    // Get a booking ID (we'll use a test booking)
    const bookingsResponse = await fetch(`${BASE_URL}/api/bookings`, {
      headers: {
        'Cookie': cookies
      }
    });

    if (!bookingsResponse.ok) {
      log('❌ Failed to fetch bookings', 'red');
      return null;
    }

    const bookingsData = await bookingsResponse.json();
    const testBooking = bookingsData.bookings?.find(b => !b.cdlLinkId);

    if (!testBooking) {
      log('⚠️  No available booking without CDL link found', 'yellow');
      log('   Skipping CDL link creation test', 'yellow');
      return null;
    }

    // Create CDL link
    const response = await fetch(`${BASE_URL}/api/cdl/links/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': cookies
      },
      body: JSON.stringify({
        bookingId: testBooking.id,
        cakePoints: 100,
        themePoints: 100,
        decorationPoints: 50,
        totalPoints: 250
      })
    });

    const data = await response.json();

    if (!response.ok) {
      log(`❌ Failed to create CDL link: ${data.error}`, 'red');
      return null;
    }

    if (!data.link.id) {
      log('❌ CDL link created but ID is missing!', 'red');
      return null;
    }

    log(`✅ CDL link created successfully with ID: ${data.link.id}`, 'green');
    log(`   Token: ${data.link.token}`, 'green');
    return data.link.token;

  } catch (error) {
    log(`❌ Error: ${error.message}`, 'red');
    return null;
  }
}

// Test 2: Load CDL data
async function testLoadCDLData(token) {
  log('\n📝 Test 2: Loading CDL Data...', 'blue');

  try {
    const response = await fetch(`${BASE_URL}/api/cdl/public/${token}`);

    if (!response.ok) {
      const error = await response.json();
      log(`❌ Failed to load CDL data: ${error.error}`, 'red');
      return null;
    }

    const data = await response.json();

    if (!data.cdlLink || !data.booking) {
      log('❌ CDL data is incomplete', 'red');
      return null;
    }

    log('✅ CDL data loaded successfully', 'green');
    log(`   Booking ID: ${data.booking.id}`, 'green');
    log(`   Available themes: ${data.themes?.length || 0}`, 'green');
    log(`   Available cakes: ${data.cakes?.length || 0}`, 'green');
    log(`   Available decorations: ${data.decorations?.length || 0}`, 'green');

    return data;

  } catch (error) {
    log(`❌ Error: ${error.message}`, 'red');
    return null;
  }
}

// Test 3: Submit CDL order
async function testSubmitCDLOrder(token, cdlData) {
  log('\n📝 Test 3: Submitting CDL Order...', 'blue');

  try {
    // Prepare submission data
    const selectedTheme = cdlData.themes?.[0] || null;
    const selectedCakes = cdlData.cakes?.slice(0, 2).map(cake => ({
      id: cake.id,
      quantity: 1
    })) || [];
    const selectedDecorations = cdlData.decorations?.slice(0, 2).map(deco => ({
      id: deco.id,
      quantity: 1
    })) || [];

    const submissionData = {
      customerName: 'Test Customer',
      customerPhone: '9876543210',
      selectedTheme: selectedTheme ? { id: selectedTheme.id } : null,
      selectedCakes,
      selectedDecorations,
      customRequests: 'This is a test submission to verify UUID generation fix'
    };

    log('   Submitting with data:', 'yellow');
    log(`   - Customer: ${submissionData.customerName}`, 'yellow');
    log(`   - Phone: ${submissionData.customerPhone}`, 'yellow');
    log(`   - Theme: ${selectedTheme?.name || 'None'}`, 'yellow');
    log(`   - Cakes: ${selectedCakes.length}`, 'yellow');
    log(`   - Decorations: ${selectedDecorations.length}`, 'yellow');

    const response = await fetch(`${BASE_URL}/api/cdl/public/${token}/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(submissionData)
    });

    const result = await response.json();

    if (!response.ok) {
      log(`❌ Submission failed: ${result.error}`, 'red');
      log('   Response details:', 'red');
      console.log(JSON.stringify(result, null, 2));
      return false;
    }

    if (!result.submissionId) {
      log('❌ Submission succeeded but no submission ID returned!', 'red');
      return false;
    }

    log('✅ CDL order submitted successfully!', 'green');
    log(`   Submission ID: ${result.submissionId}`, 'green');
    log(`   Amount to Pay: ₹${result.amountToPay || 0}`, 'green');

    if (result.breakdown) {
      log('   Breakdown:', 'green');
      log(`   - Subtotal: ₹${result.breakdown.subtotal}`, 'green');
      log(`   - Points Used: ₹${result.breakdown.pointsUsed}`, 'green');
      log(`   - Final Amount: ₹${result.breakdown.finalAmount}`, 'green');
    }

    return true;

  } catch (error) {
    log(`❌ Error: ${error.message}`, 'red');
    console.error(error);
    return false;
  }
}

// Main test runner
async function runTests() {
  log('═══════════════════════════════════════════════════════', 'blue');
  log('   CDL SUBMISSION FIX VERIFICATION TEST', 'blue');
  log('═══════════════════════════════════════════════════════', 'blue');

  log('\n🎯 Purpose: Verify that CDL submissions work after UUID fix', 'yellow');
  log('🔧 Testing: PostgreSQL UUID generation in application code', 'yellow');

  // Test 1: Create CDL Link
  const token = await testCreateCDLLink();
  if (!token) {
    log('\n❌ Test suite failed at step 1', 'red');
    log('   Please check if server is running and database is accessible', 'yellow');
    return;
  }

  // Test 2: Load CDL Data
  const cdlData = await testLoadCDLData(token);
  if (!cdlData) {
    log('\n❌ Test suite failed at step 2', 'red');
    return;
  }

  // Test 3: Submit Order
  const success = await testSubmitCDLOrder(token, cdlData);

  // Final Results
  log('\n═══════════════════════════════════════════════════════', 'blue');
  if (success) {
    log('✅ ALL TESTS PASSED!', 'green');
    log('   The CDL submission fix is working correctly.', 'green');
    log('   UUIDs are being generated properly in the application.', 'green');
  } else {
    log('❌ TESTS FAILED', 'red');
    log('   Please check the server logs for more details.', 'yellow');
  }
  log('═══════════════════════════════════════════════════════', 'blue');
}

// Run the tests
runTests().catch(error => {
  log(`\n💥 Unexpected error: ${error.message}`, 'red');
  console.error(error);
  process.exit(1);
});
