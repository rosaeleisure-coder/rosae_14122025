/**
 * Check decorations table structure
 */
import { db } from './server/db';

async function checkTable() {
  console.log('Checking cdl_decorations table structure...\n');
  
  const result: any = await db.all(`PRAGMA table_info(cdl_decorations)`);
  
  console.log('Columns in cdl_decorations:');
  result.forEach((col: any) => {
    console.log(`  - ${col.name} (${col.type})`);
  });
  
  console.log('\nExpected columns from schema:');
  console.log('  - id, name, description, category, images (JSON), price, is_active, etc.');
}

checkTable()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
