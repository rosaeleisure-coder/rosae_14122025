// Simple test script for daily revenue report
const { exec } = require('child_process');

console.log('Testing Daily Revenue Report');
console.log('===========================');

// Use curl to test the endpoint
const testUrl = 'http://localhost:5000/api/revenue/daily-report';
const command = `curl -X POST ${testUrl} -H "Content-Type: application/json" -H "X-ROSAE-SECRET: sujan-reminder-for-rosae"`;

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
