import fetch from 'node-fetch';
import { config } from 'dotenv';

config();

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';

async function recalculateRepeatCounts() {
  console.log('🔄 Recalculating repeat counts for all bookings...\n');

  try {
    // Step 1: Create admin session
    console.log('📋 Step 1: Creating admin session...');
    
    const loginResponse = await fetch(`${BASE_URL}/api/dev-login`, {
      method: 'GET',
      redirect: 'manual'
    });

    console.log(`Login status: ${loginResponse.status}`);

    // Extract session cookie
    const cookies = loginResponse.headers.get('set-cookie');
    
    if (!cookies) {
      console.log('❌ No session cookie received. Please ensure the server is running and /api/dev-login is accessible.');
      return;
    }

    console.log('✅ Session cookie received\n');

    // Step 2: Call the recalculation endpoint
    console.log('📋 Step 2: Calling recalculation endpoint...');
    
    const recalculateResponse = await fetch(`${BASE_URL}/api/bookings/recalculate-repeat-counts`, {
      method: 'POST',
      headers: {
        'Cookie': cookies,
        'Content-Type': 'application/json'
      }
    });

    console.log(`Recalculation API status: ${recalculateResponse.status}`);

    if (recalculateResponse.ok) {
      const result = await recalculateResponse.json();
      console.log('\n✅ Recalculation successful!');
      console.log(`   - Message: ${result.message}`);
      console.log(`   - Total bookings updated: ${result.totalUpdated}`);
      console.log(`   - Unique phone numbers: ${result.uniquePhones}`);
      console.log('\n🎉 Repeat counts have been recalculated for all bookings!');
    } else {
      const errorText = await recalculateResponse.text();
      console.log('❌ Recalculation failed:');
      console.log(`   Status: ${recalculateResponse.status}`);
      console.log(`   Error: ${errorText}`);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('\nPlease ensure:');
    console.error('1. The server is running on', BASE_URL);
    console.error('2. The /api/dev-login endpoint is accessible');
    console.error('3. You have the necessary permissions');
  }
}

// Run the recalculation
recalculateRepeatCounts();

