// Simple script to manually test the daily revenue report
import { db } from './server/db.js';
import { bookings } from '@shared/schema.js';
import { format, subDays } from 'date-fns';

async function testRevenueReport() {
  try {
    console.log('Testing Daily Revenue Report');
    console.log('===========================');
    
    // Get yesterday's date
    const yesterday = subDays(new Date(), 1);
    const dateStr = format(yesterday, 'yyyy-MM-dd');
    
    console.log(`\n1. Fetching bookings for ${dateStr}...`);
    
    // Query for yesterday's bookings
    const results = await db
      .select({
        id: bookings.id,
        customerName: bookings.customerName,
        bookingDate: bookings.bookingDate,
        cashAmount: bookings.cashAmount,
        upiAmount: bookings.upiAmount,
        snacksAmount: bookings.snacksAmount,
        totalAmount: bookings.totalAmount
      })
      .from(bookings)
      .where(sql`DATE(${bookings.bookingDate}) = ${dateStr}`);
    
    console.log(`✅ Found ${results.length} bookings`);
    
    // Calculate totals
    const totals = results.reduce((acc, booking) => ({
      cash: acc.cash + (booking.cashAmount || 0),
      upi: acc.upi + (booking.upiAmount || 0),
      snacks: acc.snacks + (booking.snacksAmount || 0),
      total: acc.total + (booking.totalAmount || 0),
      count: acc.count + 1
    }), { cash: 0, upi: 0, snacks: 0, total: 0, count: 0 });
    
    // Format the report
    console.log('\n2. Generating Report:');
    console.log('==================');
    console.log(`📅 Date: ${dateStr}`);
    console.log(`💵 Cash: ₹${totals.cash.toFixed(2)}`);
    console.log(`💳 UPI: ₹${totals.upi.toFixed(2)}`);
    console.log(`🍿 Snacks: ₹${totals.snacks.toFixed(2)}`);
    console.log('------------------');
    console.log(`💰 Total Revenue: ₹${totals.total.toFixed(2)}`);
    console.log(`👥 Total Bookings: ${totals.count}`);
    
    // Test webhook (optional)
    if (process.env.TEST_WEBHOOK === 'true') {
      console.log('\n3. Testing Webhook (skipping actual send)...');
      console.log('✅ Webhook test completed (simulated)');
    }
    
    console.log('\n✅ Test completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await db.destroy();
    process.exit(0);
  }
}

// Import required modules
import { sql } from 'drizzle-orm';

// Run the test
testRevenueReport();
