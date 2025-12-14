/**
 * Simple script to add the image_url column to cdl_cakes table
 */

import Database from 'better-sqlite3';

// Open the database
const db = new Database('rosae.db');

try {
  // Add image_url column to cdl_cakes table if it doesn't exist
  const tableInfo = db.prepare('PRAGMA table_info(cdl_cakes)').all();
  const hasImageUrl = tableInfo.some(column => column.name === 'image_url');
  
  if (!hasImageUrl) {
    console.log('Adding image_url column to cdl_cakes table...');
    db.exec('ALTER TABLE cdl_cakes ADD COLUMN image_url TEXT;');
    console.log('Column added successfully!');
  } else {
    console.log('image_url column already exists in cdl_cakes table.');
  }
} catch (error) {
  console.error('Error:', error);
} finally {
  // Close the database connection
  db.close();
}