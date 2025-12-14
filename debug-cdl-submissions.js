import pg from 'pg';
import { config } from 'dotenv';

config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function debugCDLSubmissions() {
  const client = await pool.connect();

  try {
    console.log('🔍 Debugging CDL Submissions...\n');

    // Check if cdl_submissions table exists and its structure
    console.log('📋 Checking cdl_submissions table structure:');
    const tableInfo = await client.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'cdl_submissions'
      ORDER BY ordinal_position;
    `);

    if (tableInfo.rows.length === 0) {
      console.log('❌ cdl_submissions table does not exist!');
      return;
    }

    console.table(tableInfo.rows);

    // Check total count of submissions
    console.log('\n📊 CDL Submissions Count:');
    const countResult = await client.query('SELECT COUNT(*) as total FROM cdl_submissions');
    console.log(`Total submissions: ${countResult.rows[0].total}`);

    // Get all submissions with details
    console.log('\n📝 All CDL Submissions:');
    const submissionsResult = await client.query(`
      SELECT
        id,
        booking_id,
        customer_name,
        customer_phone,
        selected_theme_id,
        selected_cakes,
        selected_decorations,
        final_amount_to_pay,
        payment_status,
        created_at
      FROM cdl_submissions
      ORDER BY created_at DESC
      LIMIT 20
    `);

    if (submissionsResult.rows.length === 0) {
      console.log('❌ No CDL submissions found in database!');
    } else {
      console.log(`✅ Found ${submissionsResult.rows.length} submissions:`);
      submissionsResult.rows.forEach((submission, index) => {
        console.log(`\n--- Submission ${index + 1} ---`);
        console.log(`ID: ${submission.id}`);
        console.log(`Booking ID: ${submission.booking_id}`);
        console.log(`Customer: ${submission.customer_name}`);
        console.log(`Phone: ${submission.customer_phone}`);
        console.log(`Theme ID: ${submission.selected_theme_id}`);
        console.log(`Cakes: ${submission.selected_cakes}`);
        console.log(`Decorations: ${submission.selected_decorations}`);
        console.log(`Amount: ${submission.final_amount_to_pay}`);
        console.log(`Payment Status: ${submission.payment_status}`);
        console.log(`Created: ${submission.created_at}`);
      });
    }

    // Check related tables
    console.log('\n🔗 Related Tables Count:');
    const relatedCounts = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM cdl_links) as cdl_links,
        (SELECT COUNT(*) FROM cdl_themes) as cdl_themes,
        (SELECT COUNT(*) FROM cdl_cakes) as cdl_cakes,
        (SELECT COUNT(*) FROM cdl_decorations) as cdl_decorations,
        (SELECT COUNT(*) FROM bookings WHERE cdl_link_id IS NOT NULL) as bookings_with_cdl
    `);

    const counts = relatedCounts.rows[0];
    console.log(`CDL Links: ${counts.cdl_links}`);
    console.log(`CDL Themes: ${counts.cdl_themes}`);
    console.log(`CDL Cakes: ${counts.cdl_cakes}`);
    console.log(`CDL Decorations: ${counts.cdl_decorations}`);
    console.log(`Bookings with CDL: ${counts.bookings_with_cdl}`);

    // Check if there are any recent bookings that should have CDL data
    console.log('\n📅 Recent Bookings with CDL Links:');
    const recentBookings = await client.query(`
      SELECT
        b.id,
        b.customer_name,
        b.phone_number,
        b.booking_date,
        b.cdl_link_id,
        b.cdl_completed,
        b.cdl_submission_id,
        cl.token,
        cl.status as link_status
      FROM bookings b
      LEFT JOIN cdl_links cl ON b.cdl_link_id = cl.id
      WHERE b.created_at >= NOW() - INTERVAL '30 days'
      ORDER BY b.created_at DESC
      LIMIT 10
    `);

    if (recentBookings.rows.length > 0) {
      console.log(`Found ${recentBookings.rows.length} recent bookings:`);
      recentBookings.rows.forEach((booking, index) => {
        console.log(`\n--- Booking ${index + 1} ---`);
        console.log(`ID: ${booking.id}`);
        console.log(`Customer: ${booking.customer_name}`);
        console.log(`Phone: ${booking.phone_number}`);
        console.log(`Date: ${booking.booking_date}`);
        console.log(`CDL Link ID: ${booking.cdl_link_id}`);
        console.log(`CDL Completed: ${booking.cdl_completed}`);
        console.log(`CDL Submission ID: ${booking.cdl_submission_id}`);
        console.log(`CDL Token: ${booking.token}`);
        console.log(`Link Status: ${booking.link_status}`);
      });
    } else {
      console.log('No recent bookings found.');
    }

    // Test the API endpoint query manually
    console.log('\n🔍 Testing CDL Submissions Query (Raw SQL):');
    try {
      const testQuery = `
        SELECT
          s.*,
          b.customer_name as booking_customer_name,
          b.phone_number as booking_phone,
          b.booking_date,
          cl.token,
          t.name as theme_name
        FROM cdl_submissions s
        LEFT JOIN bookings b ON s.booking_id = b.id
        LEFT JOIN cdl_links cl ON s.cdl_link_id = cl.id
        LEFT JOIN cdl_themes t ON s.selected_theme_id = t.id
        ORDER BY s.created_at DESC
        LIMIT 10
      `;

      const testResult = await client.query(testQuery);
      console.log(`✅ Query executed successfully. Found ${testResult.rows.length} rows.`);

      if (testResult.rows.length > 0) {
        console.log('\nFirst submission details:');
        console.log(JSON.stringify(testResult.rows[0], null, 2));
      }
    } catch (error) {
      console.log('❌ Error in test query:', error.message);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the debug script
debugCDLSubmissions()
  .then(() => {
    console.log('\n✅ Debug completed!');
  })
  .catch((error) => {
    console.error('\n❌ Debug failed:', error);
    process.exit(1);
  });
