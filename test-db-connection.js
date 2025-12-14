// Simple script to test database connection and daily revenue report
import { db } from './server/db.js';

async function testConnection() {
  try {
    console.log('Testing database connection...');
    
    // Test the connection by running a simple query
    const result = await db.select().from(bookings).limit(1);
    
    console.log('✅ Database connection successful!');
    console.log('Sample booking:', result[0] || 'No bookings found');
    
    // Test daily revenue calculation
    console.log('\nTesting daily revenue calculation...');
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    const revenue = await calculateDailyRevenue(yesterday);
    console.log('✅ Daily revenue calculation successful!');
    console.log('Revenue for', revenue.date, ':', revenue);
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    // Close the database connection
    await db.destroy();
    process.exit(0);
  }
}

// Import required functions and types
import { bookings } from '@shared/schema';
import { calculateDailyRevenue } from './server/jobs/daily-revenue-report.js';

testConnection();
