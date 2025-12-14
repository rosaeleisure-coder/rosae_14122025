// Simple script to test revenue data
import { db } from './server/db.js';
import { bookings } from '@shared/schema.js';
import { format, subDays } from 'date-fns';

async function runTest() {
  try {
    console.log('Testing revenue data...');
    
    // Get yesterday's date in YYYY-MM-DD format
    const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
    console.log(`Checking bookings for: ${yesterday}`);
    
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
      .where(sql`DATE(${bookings.bookingDate}) = ${yesterday}`);
    
    console.log(`\nFound ${results.length} bookings for ${yesterday}:`);
    results.forEach((booking, index) => {
      console.log(`\nBooking ${index + 1}:`);
      console.log(`Customer: ${booking.customerName}`);
      console.log(`Cash: ₹${booking.cashAmount.toFixed(2)}`);
      console.log(`UPI: ₹${booking.upiAmount.toFixed(2)}`);
      console.log(`Snacks: ₹${booking.snacksAmount.toFixed(2)}`);
      console.log(`Total: ₹${booking.totalAmount.toFixed(2)}`);
    });
    
    // Calculate totals
    const totals = results.reduce((acc, booking) => ({
      cash: acc.cash + (booking.cashAmount || 0),
      upi: acc.upi + (booking.upiAmount || 0),
      snacks: acc.snacks + (booking.snacksAmount || 0),
      total: acc.total + (booking.totalAmount || 0)
    }), { cash: 0, upi: 0, snacks: 0, total: 0 });
    
    console.log('\n📊 Daily Totals:');
    console.log(`💵 Cash: ₹${totals.cash.toFixed(2)}`);
    console.log(`💳 UPI: ₹${totals.upi.toFixed(2)}`);
    console.log(`🍿 Snacks: ₹${totals.snacks.toFixed(2)}`);
    console.log(`💰 Total Revenue: ₹${totals.total.toFixed(2)}`);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await db.destroy();
    process.exit(0);
  }
}

// Import required modules
import { sql } from 'drizzle-orm';

runTest();
