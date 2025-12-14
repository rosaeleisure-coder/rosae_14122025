import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function checkTables() {
  try {
    console.log('Checking database tables...');
    console.log('Database type: SQLite (better-sqlite3)');
    console.log('Environment:', process.env.NODE_ENV || 'development');

    // Connect to the database
    const dbPath = path.resolve(__dirname, 'rosae.db');
    console.log('Database path:', dbPath);

    const db = new Database(dbPath, { readonly: true });

    // Get all table names
    const tables = db.prepare(`
      SELECT name FROM sqlite_master
      WHERE type='table'
      AND name NOT LIKE 'sqlite_%'
      ORDER BY name
    `).all();

    console.log('\n=== DATABASE TABLES ===');
    tables.forEach((row, index) => {
      console.log(`${index + 1}. ${row.name}`);
    });

    console.log(`\nTotal tables: ${tables.length}`);

    // Check specifically for reschedules table
    const reschedulesExists = tables.some(row => row.name === 'reschedules');
    console.log(`\nReschedules table exists: ${reschedulesExists ? 'YES' : 'NO'}`);

    if (!reschedulesExists) {
      console.log('\n❌ The reschedules table is missing! This is causing the error.');
      console.log('Run the migration: npx tsx server/migrations/add_reschedules.ts');
    } else {
      console.log('\n✅ Reschedules table exists.');
    }

    db.close();

  } catch (error) {
    console.error('Error checking tables:', error);
  } finally {
    process.exit(0);
  }
}

checkTables();