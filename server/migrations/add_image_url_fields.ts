/**
 * Migration: Add imageUrl fields to CDL tables
 * 
 * This migration adds image_url columns to cdl_cakes and cdl_decorations tables
 * to support single image URLs instead of just JSON arrays.
 */

import { db } from '../db';

export async function migrateAddImageUrlFields() {
  console.log('Starting migration to add image_url fields...');

  try {
    // 1. Add image_url to cdl_cakes table
    console.log('1. Adding image_url to cdl_cakes table...');
    await db.run(`
      ALTER TABLE cdl_cakes ADD COLUMN image_url TEXT;
    `);

    // 2. Add image_url to cdl_decorations table
    console.log('2. Adding image_url to cdl_decorations table...');
    await db.run(`
      ALTER TABLE cdl_decorations ADD COLUMN image_url TEXT;
    `);

    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  }
}