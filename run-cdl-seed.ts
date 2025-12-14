/**
 * Helper script to seed CDL sample data
 */
import { seedCDLData } from './server/seed-cdl-data.js';

seedCDLData()
  .then(() => {
    console.log('Seed script finished.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Seed script failed:', err);
    process.exit(1);
  });
