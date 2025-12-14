import Database from 'better-sqlite3';

const db = new Database('rosae.db');

try {
  console.log('🗑️  Deleting booking records from 2025-09-06 to 2025-10-06...');

  // Disable foreign key constraints
  db.pragma('foreign_keys = OFF');

  // First, get the booking IDs to delete dependencies
  const bookingIds = db.prepare(`
    SELECT id FROM bookings
    WHERE created_at >= '2025-09-06T00:00:00.000Z'
    AND created_at < '2025-10-06T00:00:00.000Z'
  `).all().map(row => row.id);

  if (bookingIds.length === 0) {
    console.log('ℹ️  No bookings found in the specified date range');
  } else {
    console.log(`Found ${bookingIds.length} bookings to delete`);

    // Delete dependent records
    const placeholders = bookingIds.map(() => '?').join(',');
    db.prepare(`DELETE FROM feedbacks WHERE booking_id IN (${placeholders})`).run(bookingIds);
    db.prepare(`DELETE FROM customer_tickets WHERE booking_id IN (${placeholders})`).run(bookingIds);
    db.prepare(`DELETE FROM follow_ups WHERE booking_id IN (${placeholders})`).run(bookingIds);
    db.prepare(`DELETE FROM calendar_events WHERE booking_id IN (${placeholders})`).run(bookingIds);

    // Delete the bookings
    const result = db.prepare(`
      DELETE FROM bookings
      WHERE created_at >= '2025-09-06T00:00:00.000Z'
      AND created_at < '2025-10-06T00:00:00.000Z'
    `).run();

    console.log(`✅ Deleted ${result.changes} booking records and their dependencies`);
  }
  
  // Reset AUTOINCREMENT if the table has one
  try {
    db.prepare("DELETE FROM sqlite_sequence WHERE name='bookings';").run();
    console.log('🔄 Reset booking ID counter');
  } catch (e) {
    // sqlite_sequence might not exist if no AUTOINCREMENT columns
    console.log('ℹ️  No AUTOINCREMENT to reset');
  }
  
  // Re-enable foreign key constraints
  db.pragma('foreign_keys = ON');
  
} catch (error) {
  console.error('❌ Error:', error.message);
} finally {
  db.close();
  console.log('🔒 Database connection closed');
}
