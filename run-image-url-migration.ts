/**
 * Run the migration to add image_url fields to CDL tables
 */

import { migrateAddImageUrlFields } from './server/migrations/add_image_url_fields';

async function main() {
  try {
    await migrateAddImageUrlFields();
    console.log('Migration completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

main();