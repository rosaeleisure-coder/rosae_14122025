// Simple test script to run the daily revenue report
import { generateDailyRevenueReport } from './server/jobs/daily-revenue-report.js';

async function testDailyReport() {
  console.log('Testing daily revenue report...');
  
  // Set up environment variables for testing
  process.env.REVENUE_WEBHOOK_SECRET = 'test-secret';
  process.env.DAILY_REPORT_RECIPIENTS = '+911234567890';
  process.env.DATABASE_URL = process.env.DATABASE_URL || 'your-database-url';
  
  try {
    const result = await generateDailyRevenueReport();
    
    console.log('\nTest Results:');
    console.log(`✅ Success: ${result.success}`);
    console.log(`📝 Message: ${result.message}`);
    
    if (result.revenue) {
      console.log('\n📊 Revenue Details:');
      console.log(`📅 Date: ${result.revenue.date}`);
      console.log(`💵 Cash: ₹${result.revenue.cash.toFixed(2)}`);
      console.log(`💳 UPI: ₹${result.revenue.upi.toFixed(2)}`);
      console.log(`🍿 Snacks: ₹${result.revenue.snacks.toFixed(2)}`);
      console.log(`💰 Total: ₹${result.revenue.total.toFixed(2)}`);
      console.log(`👥 Bookings: ${result.revenue.bookingCount}`);
    }
    
    if (result.errors && result.errors.length > 0) {
      console.log('\n❌ Errors:');
      result.errors.forEach((error, index) => {
        console.log(`${index + 1}. ${error}`);
      });
    }
  } catch (error) {
    console.error('\n❌ Test failed with error:', error);
  }
}

testDailyReport();
