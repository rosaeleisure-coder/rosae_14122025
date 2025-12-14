// @ts-nocheck - Database type incompatibility
/**
 * Migration: Add weight-specific pricing to CDL cakes
 * 
 * This migration adds price_500gm and price_1000gm columns to cdl_cakes table
 * for more precise weight-based pricing control.
 */

import { db } from '../db';

export async function addCakeWeightPricing() {
    console.log('Starting CDL cake weight pricing migration...');

    try {
        // Add price_500gm column
        console.log('1. Adding price_500gm column to cdl_cakes...');
        await db.execute(`
      ALTER TABLE cdl_cakes 
      ADD COLUMN price_500gm DOUBLE NULL
    `);

        // Add price_1000gm column
        console.log('2. Adding price_1000gm column to cdl_cakes...');
        await db.execute(`
      ALTER TABLE cdl_cakes 
      ADD COLUMN price_1000gm DOUBLE NULL
    `);

        console.log('✅ CDL cake weight pricing migration completed successfully!');
        console.log('');
        console.log('Added columns:');
        console.log('  - price_500gm (nullable DOUBLE) - Price for 500gm cakes');
        console.log('  - price_1000gm (nullable DOUBLE) - Price for 1kg cakes');
        console.log('');
        console.log('Note: Existing cakes will use fallback formula until you set specific prices.');

        return true;
    } catch (error) {
        console.error('❌ Migration failed:', error);
        throw error;
    }
}

// Run migration if called directly
if (import.meta.url === `file://${process.argv[1]}` || import.meta.url.endsWith(process.argv[1])) {
    addCakeWeightPricing()
        .then(() => {
            console.log('Migration script finished.');
            process.exit(0);
        })
        .catch((err) => {
            console.error('Migration script failed:', err);
            process.exit(1);
        });
}
