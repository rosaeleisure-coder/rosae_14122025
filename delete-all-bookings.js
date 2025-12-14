import Database from 'better-sqlite3';

const db = new Database('rosae.db');

try {
  console.log('🗑️  Deleting ALL booking data and dependencies...');

  // Disable foreign key constraints temporarily
  db.pragma('foreign_keys = OFF');

  // Get count of bookings before deletion
  const bookingCount = db.prepare('SELECT COUNT(*) as count FROM bookings').get().count;
  console.log(`📊 Found ${bookingCount} bookings to delete`);

  if (bookingCount === 0) {
    console.log('ℹ️  No bookings found to delete');
  } else {
    // Delete all dependent records first (in order of dependencies)
    
    // 1. Delete reviews (references bookings)
    const reviewsDeleted = db.prepare('DELETE FROM reviews WHERE booking_id IN (SELECT id FROM bookings)').run();
    console.log(`🗑️  Deleted ${reviewsDeleted.changes} reviews`);

    // 2. Delete feedbacks (references bookings)
    const feedbacksDeleted = db.prepare('DELETE FROM feedbacks WHERE booking_id IN (SELECT id FROM bookings)').run();
    console.log(`🗑️  Deleted ${feedbacksDeleted.changes} feedbacks`);

    // 3. Delete customer tickets (references bookings)
    const ticketsDeleted = db.prepare('DELETE FROM customer_tickets WHERE booking_id IN (SELECT id FROM bookings)').run();
    console.log(`🗑️  Deleted ${ticketsDeleted.changes} customer tickets`);

    // 4. Delete follow ups (references bookings)
    const followUpsDeleted = db.prepare('DELETE FROM follow_ups WHERE booking_id IN (SELECT id FROM bookings)').run();
    console.log(`🗑️  Deleted ${followUpsDeleted.changes} follow ups`);

    // 5. Delete calendar events (references bookings)
    const calendarEventsDeleted = db.prepare('DELETE FROM calendar_events WHERE booking_id IN (SELECT id FROM bookings)').run();
    console.log(`🗑️  Deleted ${calendarEventsDeleted.changes} calendar events`);

    // 6. Delete refund requests (references bookings)
    const refundRequestsDeleted = db.prepare('DELETE FROM refund_requests WHERE booking_id IN (SELECT id FROM bookings)').run();
    console.log(`🗑️  Deleted ${refundRequestsDeleted.changes} refund requests`);

    // 7. Finally, delete all bookings
    const bookingsDeleted = db.prepare('DELETE FROM bookings').run();
    console.log(`🗑️  Deleted ${bookingsDeleted.changes} bookings`);

    // Reset AUTOINCREMENT counters for all affected tables
    const tablesToReset = [
      'bookings',
      'reviews', 
      'feedbacks',
      'customer_tickets',
      'follow_ups',
      'calendar_events',
      'refund_requests'
    ];

    for (const table of tablesToReset) {
      try {
        db.prepare(`DELETE FROM sqlite_sequence WHERE name='${table}'`).run();
        console.log(`🔄 Reset ${table} ID counter`);
      } catch (e) {
        // sqlite_sequence might not exist for some tables
        console.log(`ℹ️  No AUTOINCREMENT to reset for ${table}`);
      }
    }

    console.log(`✅ Successfully deleted all ${bookingCount} bookings and their dependencies`);
  }
  
  // Re-enable foreign key constraints
  db.pragma('foreign_keys = ON');
  
  // Verify deletion
  const remainingBookings = db.prepare('SELECT COUNT(*) as count FROM bookings').get().count;
  const remainingReviews = db.prepare('SELECT COUNT(*) as count FROM reviews').get().count;
  const remainingFeedbacks = db.prepare('SELECT COUNT(*) as count FROM feedbacks').get().count;
  const remainingTickets = db.prepare('SELECT COUNT(*) as count FROM customer_tickets').get().count;
  const remainingFollowUps = db.prepare('SELECT COUNT(*) as count FROM follow_ups').get().count;
  const remainingCalendarEvents = db.prepare('SELECT COUNT(*) as count FROM calendar_events').get().count;
  const remainingRefundRequests = db.prepare('SELECT COUNT(*) as count FROM refund_requests').get().count;

  console.log('\n📊 Verification - Remaining records:');
  console.log(`   Bookings: ${remainingBookings}`);
  console.log(`   Reviews: ${remainingReviews}`);
  console.log(`   Feedbacks: ${remainingFeedbacks}`);
  console.log(`   Customer Tickets: ${remainingTickets}`);
  console.log(`   Follow Ups: ${remainingFollowUps}`);
  console.log(`   Calendar Events: ${remainingCalendarEvents}`);
  console.log(`   Refund Requests: ${remainingRefundRequests}`);

  if (remainingBookings === 0 && remainingReviews === 0 && remainingFeedbacks === 0 && 
      remainingTickets === 0 && remainingFollowUps === 0 && remainingCalendarEvents === 0 && 
      remainingRefundRequests === 0) {
    console.log('\n🎉 All booking data successfully deleted!');
  } else {
    console.log('\n⚠️  Some records may still remain - please check manually');
  }
  
} catch (error) {
  console.error('❌ Error:', error.message);
  console.error('Stack trace:', error.stack);
} finally {
  db.close();
  console.log('\n🔒 Database connection closed');
}
