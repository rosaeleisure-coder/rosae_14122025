import Database from 'better-sqlite3';

const db = new Database('rosae.db');

try {
  console.log('Reviews table structure:');
  console.log(db.prepare('PRAGMA table_info(reviews)').all());
  
  console.log('\nFeedbacks table structure:');
  console.log(db.prepare('PRAGMA table_info(feedbacks)').all());
  
  console.log('\nCustomer tickets table structure:');
  console.log(db.prepare('PRAGMA table_info(customer_tickets)').all());
  
  console.log('\nFollow ups table structure:');
  console.log(db.prepare('PRAGMA table_info(follow_ups)').all());
  
  console.log('\nCalendar events table structure:');
  console.log(db.prepare('PRAGMA table_info(calendar_events)').all());
  
  console.log('\nRefund requests table structure:');
  console.log(db.prepare('PRAGMA table_info(refund_requests)').all());
  
} catch (error) {
  console.error('Error:', error.message);
} finally {
  db.close();
}
