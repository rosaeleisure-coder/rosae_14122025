/**
 * Check if CDL tables exist
 */
import { db } from './server/db';

async function checkCDLTables() {
  console.log('Checking CDL tables...\n');
  
  const tables = [
    'cdl_links',
    'cdl_themes',
    'cdl_cakes',
    'cdl_decorations',
    'cdl_submissions',
    'cdl_coupons',
    'cdl_coupon_usage',
    'cdl_testimonials',
    'cdl_gallery'
  ];
  
  for (const table of tables) {
    try {
      const result = await db.run(`SELECT name FROM sqlite_master WHERE type='table' AND name='${table}'`);
      const count: any = await db.get(`SELECT COUNT(*) as count FROM ${table}`);
      console.log(`✅ ${table} exists (${count.count} rows)`);
    } catch (error: any) {
      console.log(`❌ ${table} does NOT exist - ${error.message}`);
    }
  }
  
  // Check bookings table for CDL columns
  console.log('\nChecking bookings table CDL columns...');
  try {
    const result: any = await db.get(`PRAGMA table_info(bookings)`);
    const columns: any = await db.all(`PRAGMA table_info(bookings)`);
    const cdlColumns = columns.filter((c: any) => c.name.startsWith('cdl_'));
    console.log(`Found ${cdlColumns.length} CDL columns in bookings:`);
    cdlColumns.forEach((c: any) => {
      console.log(`  - ${c.name} (${c.type})`);
    });
  } catch (error: any) {
    console.log(`❌ Error checking bookings: ${error.message}`);
  }
}

checkCDLTables()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
