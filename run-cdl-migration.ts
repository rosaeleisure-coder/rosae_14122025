/**
 * Helper script to run CDL migration
 */
import { migrateAddCDLFeature } from './server/migrations/add_cdl_feature.js';

console.log('🚀 Running CDL migration...\n');

migrateAddCDLFeature()
  .then(() => {
    console.log('\n✅ Migration completed successfully!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('\n❌ Migration failed:', err);
    process.exit(1);
  });
