/**
 * Check all CDL tables structure
 */
import { db } from './server/db';

async function checkTables() {
  const tables = ['cdl_themes', 'cdl_cakes', 'cdl_decorations'];
  
  for (const table of tables) {
    console.log(`\n${table}:`);
    const result: any = await db.all(`PRAGMA table_info(${table})`);
    result.forEach((col: any) => {
      console.log(`  - ${col.name}`);
    });
  }
}

checkTables()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
