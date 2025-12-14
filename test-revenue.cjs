// Simple test script for daily revenue report (CommonJS version)
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('Testing Daily Revenue Report');
console.log('===========================');

// Read .env file to get the secret
const envPath = path.join(__dirname, '.env');
let webhookSecret = 'sujan-reminder-for-rosae'; // default from your .env

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  const secretMatch = envContent.match(/REVENUE_WEBHOOK_SECRET=([^\n]+)/);
  if (secretMatch && secretMatch[1]) {
    webhookSecret = secretMatch[1].trim();
  }
}

// Use curl to test the endpoint
const testUrl = 'http://localhost:5000/api/revenue/daily-report';
const command = `curl -X POST ${testUrl} -H "Content-Type: application/json" -H "X-ROSAE-SECRET: ${webhookSecret}"`;

console.log('Sending test request to:', testUrl);
console.log('Using secret from .env file');
console.log('\nResponse:');

// Execute the curl command
exec(command, (error, stdout, stderr) => {
  if (error) {
    console.error('Error executing request:', error.message);
    return;
  }
  if (stderr) {
    console.error('Error:', stderr);
    return;
  }
  
  try {
    const response = JSON.parse(stdout);
    console.log(JSON.stringify(response, null, 2));
    
    if (response.success) {
      console.log('\n✅ Test successful! The report should be sent to the configured numbers.');
    } else {
      console.log('\n❌ Test failed. Check the server logs for details.');
      if (response.errors) {
        console.log('Errors:', response.errors.join('\n'));
      }
    }
  } catch (e) {
    console.log('Raw response:', stdout);
    console.error('Error parsing response:', e.message);
  }
});
