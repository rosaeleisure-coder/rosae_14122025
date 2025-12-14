/**
 * Test CDL API endpoint
 */

async function testCDLAPI() {
  const token = '78f08b40d555ba0e957b43bcb492dfd6';
  const url = `http://localhost:5000/api/cdl/public/${token}`;
  
  console.log(`Testing CDL API: ${url}\n`);
  
  try {
    const response = await fetch(url);
    console.log(`Status: ${response.status} ${response.statusText}`);
    
    const data = await response.json();
    console.log('\nResponse data:');
    console.log(JSON.stringify(data, null, 2));
    
  } catch (error: any) {
    console.error('Error:', error.message);
  }
}

testCDLAPI();
