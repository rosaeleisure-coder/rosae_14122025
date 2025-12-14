/**
 * Test CDL endpoint directly
 */
import { db } from './server/db';
import { cdlLinks, cdlThemes, cdlCakes, cdlDecorations, bookings } from './shared/schema';
import { eq } from 'drizzle-orm';

async function testCDLEndpoint() {
  // Get a real token from database
  console.log('Fetching CDL links from database...\n');
  
  const links = await db.select().from(cdlLinks).limit(5);
  console.log(`Found ${links.length} CDL links:`);
  links.forEach((link, i) => {
    console.log(`${i + 1}. Token: ${link.token}, Booking: ${link.bookingId}, Status: ${link.status}`);
  });
  
  if (links.length === 0) {
    console.log('\n❌ No CDL links found in database!');
    process.exit(1);
  }
  
  const testToken = links[0].token;
  console.log(`\nTesting with token: ${testToken}`);
  
  // Simulate the API endpoint logic
  try {
    console.log('\n1. Finding CDL link...');
    const cdlLink = await db.query.cdlLinks.findFirst({
      where: eq(cdlLinks.token, testToken),
    });
    
    if (!cdlLink) {
      console.log('❌ CDL link not found!');
      process.exit(1);
    }
    console.log('✅ CDL link found:', cdlLink.id);
    
    console.log('\n2. Finding booking...');
    const booking = await db.query.bookings.findFirst({
      where: eq(bookings.id, cdlLink.bookingId),
    });
    
    if (!booking) {
      console.log('❌ Booking not found!');
      process.exit(1);
    }
    console.log('✅ Booking found:', booking.id, '-', booking.customerName);
    
    console.log('\n3. Fetching active themes...');
    const activeThemes = await db.query.cdlThemes.findMany({
      where: eq(cdlThemes.isActive, true),
    });
    console.log(`✅ Found ${activeThemes.length} active themes`);
    
    console.log('\n4. Fetching active cakes...');
    const activeCakes = await db.query.cdlCakes.findMany({
      where: eq(cdlCakes.isActive, true),
    });
    console.log(`✅ Found ${activeCakes.length} active cakes`);
    
    console.log('\n5. Fetching active decorations...');
    const activeDecorations = await db.query.cdlDecorations.findMany({
      where: eq(cdlDecorations.isActive, true),
    });
    console.log(`✅ Found ${activeDecorations.length} active decorations`);
    
    console.log('\n✅ All checks passed! API should work.');
    
    console.log('\nResponse data would be:');
    console.log({
      booking: {
        id: booking.id,
        customerName: booking.customerName,
        phoneNumber: booking.phoneNumber,
        bookingDate: booking.bookingDate,
      },
      points: {
        cakePoints: cdlLink.cakePoints,
        themePoints: cdlLink.themePoints,
        decorationPoints: cdlLink.decorationPoints,
        totalPoints: cdlLink.totalPoints,
      },
      themes: activeThemes.length,
      cakes: activeCakes.length,
      decorations: activeDecorations.length,
    });
    
  } catch (error: any) {
    console.error('\n❌ Error:', error.message);
    console.error(error);
    process.exit(1);
  }
}

testCDLEndpoint()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
