/**
 * Debug CDL schema availability
 */
import { db } from './server/db';

console.log('Checking db.query object...\n');

console.log('db.query exists?', !!db.query);
console.log('db.query.bookings exists?', !!db.query?.bookings);
console.log('db.query.cdlLinks exists?', !!db.query?.cdlLinks);
console.log('db.query.cdlThemes exists?', !!db.query?.cdlThemes);
console.log('db.query.cdlCakes exists?', !!db.query?.cdlCakes);
console.log('db.query.cdlDecorations exists?', !!db.query?.cdlDecorations);

console.log('\nAll keys in db.query:');
if (db.query) {
  const keys = Object.keys(db.query);
  console.log(`Total: ${keys.length} tables`);
  const cdlKeys = keys.filter(k => k.toLowerCase().includes('cdl'));
  console.log(`CDL tables: ${cdlKeys.length}`);
  console.log('CDL tables:', cdlKeys);
}

process.exit(0);
