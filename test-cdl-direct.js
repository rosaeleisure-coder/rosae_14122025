import pg from "pg";
import { config } from "dotenv";
import { nanoid } from "nanoid";

config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function testCDLSubmissionDirect() {
  const client = await pool.connect();

  try {
    console.log("🧪 Testing CDL Submission Direct to Database...\n");

    // Step 1: Get our test CDL link and booking
    console.log("📋 Step 1: Finding test CDL link...");
    const cdlLinkResult = await client.query(`
      SELECT cl.*, b.customer_name, b.phone_number
      FROM cdl_links cl
      JOIN bookings b ON cl.booking_id = b.id
      WHERE b.customer_name = 'Test Customer CDL'
      LIMIT 1
    `);

    if (cdlLinkResult.rows.length === 0) {
      console.log(
        "❌ No test CDL link found. Run populate-cdl-items.js first.",
      );
      return;
    }

    const cdlLink = cdlLinkResult.rows[0];
    console.log(`✅ Found test CDL link: ${cdlLink.token}`);
    console.log(`   - Booking ID: ${cdlLink.booking_id}`);
    console.log(`   - Points available: ${cdlLink.total_points}`);

    // Step 2: Get available themes, cakes, and decorations
    console.log("\n📝 Step 2: Getting available items...");
    const themesResult = await client.query(
      "SELECT * FROM cdl_themes WHERE is_active = 1 LIMIT 1",
    );
    const cakesResult = await client.query(
      "SELECT * FROM cdl_cakes WHERE is_active = 1 LIMIT 1",
    );
    const decorationsResult = await client.query(
      "SELECT * FROM cdl_decorations WHERE is_active = 1 LIMIT 1",
    );

    if (
      themesResult.rows.length === 0 ||
      cakesResult.rows.length === 0 ||
      decorationsResult.rows.length === 0
    ) {
      console.log("❌ Missing CDL items. Run populate-cdl-items.js first.");
      return;
    }

    const selectedTheme = themesResult.rows[0];
    const selectedCake = cakesResult.rows[0];
    const selectedDecoration = decorationsResult.rows[0];

    console.log(`✅ Found items:`);
    console.log(`   - Theme: ${selectedTheme.name} (₹${selectedTheme.price})`);
    console.log(`   - Cake: ${selectedCake.name} (₹${selectedCake.price})`);
    console.log(
      `   - Decoration: ${selectedDecoration.name} (₹${selectedDecoration.price})`,
    );

    // Step 3: Calculate costs (simulating the submission logic)
    console.log("\n💰 Step 3: Calculating costs...");

    const selectedThemePrice = selectedTheme.price;
    const themePointsUsed = Math.min(selectedThemePrice, cdlLink.theme_points);

    const cakesSubtotal = selectedCake.price * 1; // quantity = 1
    const cakePointsUsed = Math.min(cakesSubtotal, cdlLink.cake_points);

    const decorationsSubtotal = selectedDecoration.price * 2; // quantity = 2
    const decorationPointsUsed = Math.min(
      decorationsSubtotal,
      cdlLink.decoration_points,
    );

    const totalPointsUsed =
      themePointsUsed + cakePointsUsed + decorationPointsUsed;
    const subtotalAmount =
      selectedThemePrice + cakesSubtotal + decorationsSubtotal;
    const finalAmountToPay = Math.max(0, subtotalAmount - totalPointsUsed);

    console.log(
      `   - Theme: ₹${selectedThemePrice} (${themePointsUsed} points used)`,
    );
    console.log(
      `   - Cakes: ₹${cakesSubtotal} (${cakePointsUsed} points used)`,
    );
    console.log(
      `   - Decorations: ₹${decorationsSubtotal} (${decorationPointsUsed} points used)`,
    );
    console.log(`   - Total points used: ${totalPointsUsed}`);
    console.log(`   - Subtotal: ₹${subtotalAmount}`);
    console.log(`   - Final amount to pay: ₹${finalAmountToPay}`);

    // Step 4: Create the submission
    console.log("\n📤 Step 4: Creating CDL submission...");

    const selectedCakesData = [
      {
        id: selectedCake.id,
        name: selectedCake.name,
        price: selectedCake.price,
        quantity: 1,
      },
    ];

    const selectedDecorationsData = [
      {
        id: selectedDecoration.id,
        name: selectedDecoration.name,
        price: selectedDecoration.price,
        quantity: 2,
      },
    ];

    const submissionId = nanoid();

    await client.query(
      `
      INSERT INTO cdl_submissions (
        id, cdl_link_id, booking_id, customer_name, customer_phone,
        selected_theme_id, selected_theme_price, theme_points_used,
        selected_cakes, cakes_subtotal, cake_points_used,
        selected_decorations, decorations_subtotal, decoration_points_used,
        custom_requests, total_points_used, subtotal_amount,
        coupon_discount, final_amount_to_pay, payment_status,
        created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15,
        $16, $17, $18, $19, $20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )
    `,
      [
        submissionId,
        cdlLink.id,
        cdlLink.booking_id,
        "Test Customer Updated",
        "9876543210",
        selectedTheme.id,
        selectedThemePrice,
        themePointsUsed,
        JSON.stringify(selectedCakesData),
        cakesSubtotal,
        cakePointsUsed,
        JSON.stringify(selectedDecorationsData),
        decorationsSubtotal,
        decorationPointsUsed,
        "Please arrange for romantic lighting and soft music. Extra decorations around the seating area.",
        totalPointsUsed,
        subtotalAmount,
        0, // no coupon discount
        finalAmountToPay,
        finalAmountToPay === 0 ? "free" : "pending",
      ],
    );

    console.log(`✅ CDL submission created with ID: ${submissionId}`);

    // Step 5: Update the booking to mark CDL as completed
    console.log("\n🔄 Step 5: Updating booking...");
    await client.query(
      `
      UPDATE bookings
      SET cdl_completed = 1, cdl_submission_id = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
    `,
      [submissionId, cdlLink.booking_id],
    );

    await client.query(
      `
      UPDATE cdl_links
      SET status = 'completed', updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `,
      [cdlLink.id],
    );

    console.log("✅ Booking and CDL link updated");

    // Step 6: Update selection counts for analytics
    console.log("\n📊 Step 6: Updating analytics...");
    await client.query(
      "UPDATE cdl_themes SET selection_count = selection_count + 1 WHERE id = $1",
      [selectedTheme.id],
    );
    await client.query(
      "UPDATE cdl_cakes SET selection_count = selection_count + 1 WHERE id = $1",
      [selectedCake.id],
    );
    await client.query(
      "UPDATE cdl_decorations SET selection_count = selection_count + 1 WHERE id = $1",
      [selectedDecoration.id],
    );

    console.log("✅ Analytics updated");

    // Step 7: Verify the submission was created
    console.log("\n🔍 Step 7: Verifying submission...");
    const verificationResult = await client.query(
      `
      SELECT
        s.*,
        b.customer_name as booking_customer_name,
        b.booking_date,
        t.name as theme_name,
        cl.token
      FROM cdl_submissions s
      JOIN bookings b ON s.booking_id = b.id
      JOIN cdl_themes t ON s.selected_theme_id = t.id
      JOIN cdl_links cl ON s.cdl_link_id = cl.id
      WHERE s.id = $1
    `,
      [submissionId],
    );

    if (verificationResult.rows.length > 0) {
      const submission = verificationResult.rows[0];
      console.log("✅ Submission verified in database!");
      console.log("\n📋 Submission Details:");
      console.log(`   - Customer: ${submission.customer_name}`);
      console.log(`   - Phone: ${submission.customer_phone}`);
      console.log(`   - Theme: ${submission.theme_name}`);
      console.log(`   - Selected Cakes: ${submission.selected_cakes}`);
      console.log(
        `   - Selected Decorations: ${submission.selected_decorations}`,
      );
      console.log(`   - Custom Requests: ${submission.custom_requests}`);
      console.log(`   - Final Amount: ₹${submission.final_amount_to_pay}`);
      console.log(`   - Payment Status: ${submission.payment_status}`);
      console.log(`   - Created: ${submission.created_at}`);
    } else {
      console.log("❌ Submission not found in database!");
    }

    // Step 8: Check total submissions count
    console.log("\n📊 Step 8: Final statistics...");
    const statsResult = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM cdl_submissions) as total_submissions,
        (SELECT COUNT(*) FROM cdl_links WHERE status = 'completed') as completed_links,
        (SELECT COUNT(*) FROM bookings WHERE cdl_completed = 1) as completed_bookings
    `);

    const stats = statsResult.rows[0];
    console.log(`   - Total CDL submissions: ${stats.total_submissions}`);
    console.log(`   - Completed CDL links: ${stats.completed_links}`);
    console.log(
      `   - Bookings with completed CDL: ${stats.completed_bookings}`,
    );

    console.log("\n🎉 Test completed successfully!");
    console.log("\n📝 What you can do now:");
    console.log("1. 🖥️  Start your server: npm run dev");
    console.log('2. 🌐 Visit the admin panel and go to "Customer Orders" page');
    console.log(
      "3. 👀 You should see the test submission with all the details",
    );
    console.log("4. 💳 You can mark the payment as completed");
    console.log(
      "\n🔗 Test CDL URL: http://localhost:5000/cdl/" + cdlLink.token,
    );
  } catch (error) {
    console.error("❌ Test failed:", error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the test
testCDLSubmissionDirect()
  .then(() => {
    console.log("\n✅ Direct CDL test completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n💥 Direct CDL test failed:", error);
    process.exit(1);
  });
