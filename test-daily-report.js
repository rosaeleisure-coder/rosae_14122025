// Simple test script to run the daily revenue report
const { generateDailyRevenueReport } = require('./server/jobs/daily-revenue-report');

async function testDailyReport() {
  console.log('Testing daily revenue report...');
  
  // Test with yesterday's date
  const result = await generateDailyRevenueReport();
  
  console.log('Test Results:');
  console.log(`Success: ${result.success}`);
  console.log(`Message: ${result.message}`);
  
  if (result.revenue) {
    console.log('\nRevenue Details:');
    console.log(`Date: ${result.revenue.date}`);
    console.log(`Cash: ₹${result.revenue.cash.toFixed(2)}`);
    console.log(`UPI: ₹${result.revenue.upi.toFixed(2)}`);
    console.log(`Snacks: ₹${result.revenue.snacks.toFixed(2)}`);
    console.log(`Total: ₹${result.revenue.total.toFixed(2)}`);
    console.log(`Bookings: ${result.revenue.bookingCount}`);
  }
  
  if (result.errors && result.errors.length > 0) {
    console.log('\nErrors:');
    result.errors.forEach((error, index) => {
      console.log(`${index + 1}. ${error}`);
    });
  }
}

testDailyReport().catch(console.error);
