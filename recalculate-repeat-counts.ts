import "dotenv/config";
import { storage } from "./server/storage";
import { initializeDatabase } from "./server/db";

async function recalculateRepeatCounts() {
  console.log('🔄 Recalculating repeat counts for all bookings...\n');

  try {
    // Initialize database connection
    console.log('📋 Initializing database connection...');
    await initializeDatabase();
    console.log('✅ Database connected\n');

    // Run recalculation
    console.log('📋 Starting recalculation...');
    const result = await storage.recalculateAllRepeatCounts();
    
    console.log('\n✅ Recalculation successful!');
    console.log(`   - Total bookings updated: ${result.totalUpdated}`);
    console.log(`   - Unique phone numbers: ${result.uniquePhones}`);
    console.log('\n🎉 Repeat counts have been recalculated for all bookings!');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

// Run the recalculation
recalculateRepeatCounts();

