import Database from 'better-sqlite3';

const db = new Database('rosae.db');

try {
  // Check how many bookings exist
  const count = db.prepare('SELECT COUNT(*) as count FROM bookings;').get();
  console.log(`📊 Current booking records: ${count.count}`);
  
  if (count.count > 0) {
    // Show some sample bookings
    const sample = db.prepare('SELECT * FROM bookings LIMIT 3;').all();
    console.log('\n📋 Sample bookings:');
    sample.forEach((booking, index) => {
      console.log(`${index + 1}. ID: ${booking.id}, Name: ${booking.customer_name || 'N/A'}, Date: ${booking.booking_date || 'N/A'}`);
    });
  }
  
} catch (error) {
  console.error('❌ Error:', error.message);
} finally {
  db.close();
}
