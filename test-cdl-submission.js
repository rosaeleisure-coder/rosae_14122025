import fetch from 'node-fetch';
import { config } from 'dotenv';

config();

// Test data for CDL submission
const testSubmissionData = {
  customerName: 'John Doe Test',
  customerPhone: '9876543210',
  selectedTheme: {
    id: 'some-theme-id', // We'll get this from the API
    name: 'Romantic Rose'
  },
  selectedCakes: [
    {
      id: 'some-cake-id', // We'll get this from the API
      quantity: 1,
      name: 'Chocolate Truffle Cake'
    }
  ],
  selectedDecorations: [
    {
      id: 'some-decoration-id', // We'll get this from the API
      quantity: 2,
      name: 'Heart-shaped Balloons'
    }
  ],
  customRequests: 'Please arrange for soft music and dim lighting'
};

const BASE_URL = 'http://localhost:5000';
const CDL_TOKEN = 'quoAcDHsnzrgxvfNN9fNa'; // From our test data

async function testCDLFlow() {
  console.log('🧪 Testing CDL Submission Flow...\n');

  try {
    // Step 1: Get CDL link data (themes, cakes, decorations)
    console.log('📋 Step 1: Fetching CDL link data...');
    const cdlResponse = await fetch(`${BASE_URL}/api/cdl/public/${CDL_TOKEN}`);

    if (!cdlResponse.ok) {
      console.error('❌ Failed to fetch CDL data:', await cdlResponse.text());
      return;
    }

    const cdlData = await cdlResponse.json();
    console.log('✅ CDL Data fetched successfully');
    console.log(`   - Available themes: ${cdlData.themes?.length || 0}`);
    console.log(`   - Available cakes: ${cdlData.cakes?.length || 0}`);
    console.log(`   - Available decorations: ${cdlData.decorations?.length || 0}`);
    console.log(`   - Points available: ${cdlData.points?.totalPoints || 0}`);

    // Update test data with actual IDs
    if (cdlData.themes && cdlData.themes.length > 0) {
      testSubmissionData.selectedTheme.id = cdlData.themes[0].id;
      console.log(`   ✓ Using theme: ${cdlData.themes[0].name} (ID: ${cdlData.themes[0].id})`);
    }

    if (cdlData.cakes && cdlData.cakes.length > 0) {
      testSubmissionData.selectedCakes[0].id = cdlData.cakes[0].id;
      console.log(`   ✓ Using cake: ${cdlData.cakes[0].name} (ID: ${cdlData.cakes[0].id})`);
    }

    if (cdlData.decorations && cdlData.decorations.length > 0) {
      testSubmissionData.selectedDecorations[0].id = cdlData.decorations[0].id;
      console.log(`   ✓ Using decoration: ${cdlData.decorations[0].name} (ID: ${cdlData.decorations[0].id})`);
    }

    // Step 2: Submit the CDL form
    console.log('\n📤 Step 2: Submitting CDL form...');
    const submitResponse = await fetch(`${BASE_URL}/api/cdl/public/${CDL_TOKEN}/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testSubmissionData)
    });

    if (!submitResponse.ok) {
      const errorText = await submitResponse.text();
      console.error('❌ Failed to submit CDL:', errorText);
      return;
    }

    const submitResult = await submitResponse.json();
    console.log('✅ CDL Submission successful!');
    console.log(`   - Submission ID: ${submitResult.submissionId}`);
    console.log(`   - Amount to pay: ₹${submitResult.amountToPay}`);
    console.log(`   - Points used: ${submitResult.breakdown?.pointsUsed || 0}`);
    console.log(`   - Message: ${submitResult.message}`);

    // Step 3: Verify submission appears in admin API
    console.log('\n🔍 Step 3: Checking if submission appears in admin API...');

    // We need to simulate authentication for the admin API
    // For now, let's check the database directly
    console.log('   ⏳ Waiting 2 seconds for database to update...');
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Check database using our debug script
    console.log('   📊 Running database check...');
    const { spawn } = await import('child_process');

    return new Promise((resolve, reject) => {
      const debugProcess = spawn('node', ['debug-cdl-submissions.js'], {
        stdio: 'inherit',
        cwd: process.cwd()
      });

      debugProcess.on('close', (code) => {
        if (code === 0) {
          console.log('\n✅ Test completed successfully!');
          console.log('\n📝 Summary:');
          console.log('1. ✅ CDL link data fetched');
          console.log('2. ✅ Customer form submitted');
          console.log('3. ✅ Database updated');
          console.log('\n🎉 The CDL system is working! Check the Customer Orders page in the admin panel.');
          resolve();
        } else {
          console.log('\n❌ Database check failed');
          reject(new Error('Database check failed'));
        }
      });

      debugProcess.on('error', (error) => {
        console.error('❌ Failed to run database check:', error);
        reject(error);
      });
    });

  } catch (error) {
    console.error('❌ Test failed:', error);
    throw error;
  }
}

// Install node-fetch if not present
async function ensureFetch() {
  try {
    await import('node-fetch');
  } catch (error) {
    console.log('📦 Installing node-fetch...');
    const { execSync } = await import('child_process');
    execSync('npm install node-fetch@2', { stdio: 'inherit' });
    console.log('✅ node-fetch installed successfully');
  }
}

// Run the test
(async () => {
  try {
    await ensureFetch();
    await testCDLFlow();
    process.exit(0);
  } catch (error) {
    console.error('\n💥 Test suite failed:', error);
    process.exit(1);
  }
})();
