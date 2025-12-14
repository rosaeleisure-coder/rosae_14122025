import { generateDailyRevenueReport } from './server/jobs/daily-revenue-report';

/**
 * Test script for daily revenue report
 * Run with: npx tsx test-daily-revenue.ts
 */

async function test() {
  console.log('\n🧪 Testing Daily Revenue Report\n');
  console.log('Environment Configuration:');
  console.log('- DAILY_REPORT_WEBHOOK_URL:', process.env.DAILY_REPORT_WEBHOOK_URL || process.env.TURBODEV_API_URL || 'NOT SET');
  console.log('- DAILY_REPORT_RECIPIENTS:', process.env.DAILY_REPORT_RECIPIENTS || 'NOT SET');
  console.log('- REMINDER_SECRET:', process.env.REMINDER_SECRET ? 'SET' : 'NOT SET');
  console.log('\n---\n');

  try {
    const result = await generateDailyRevenueReport();
    
    console.log('\n📊 Report Result:');
    console.log('- Success:', result.success);
    console.log('- Message:', result.message);
    
    if (result.revenue) {
      console.log('\n💰 Revenue Details:');
      console.log(`- Date: ${result.revenue.date}`);
      console.log(`- Cash: ₹${result.revenue.cash.toFixed(2)}`);
      console.log(`- UPI: ₹${result.revenue.upi.toFixed(2)}`);
      console.log(`- Snacks: ₹${result.revenue.snacks.toFixed(2)}`);
      console.log(`- Total: ₹${result.revenue.total.toFixed(2)}`);
      console.log(`- Bookings: ${result.revenue.bookingCount}`);
    }
    
    if (result.errors && result.errors.length > 0) {
      console.log('\n❌ Errors:');
      result.errors.forEach(error => console.log(`  - ${error}`));
    }
    
    process.exit(result.success ? 0 : 1);
  } catch (error) {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  }
}

test();
