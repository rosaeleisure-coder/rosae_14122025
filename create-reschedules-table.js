import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function createReschedulesTable() {
  try {
    console.log('Creating reschedules table...');

    // Connect to the database
    const dbPath = path.resolve(__dirname, 'rosae.db');
    console.log('Database path:', dbPath);

    const db = new Database(dbPath);

    // Drop the table if it exists to ensure clean recreation
    db.exec(`DROP TABLE IF EXISTS reschedules;`);

    // Create the reschedules table
    db.exec(`
      CREATE TABLE reschedules (
        id TEXT PRIMARY KEY DEFAULT (hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
              substr(hex(randomblob(2)),2) || '-' ||
              substr('89ab',abs(random()) % 4 + 1, 1) ||
              substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))),
        booking_id TEXT NOT NULL REFERENCES bookings(id),
        old_date TEXT NOT NULL,
        old_time_slot TEXT NOT NULL,
        new_date TEXT NOT NULL,
        new_time_slot TEXT NOT NULL,
        reason TEXT NOT NULL,
        created_by TEXT REFERENCES users(id),
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      );
    `);

    console.log('✅ Reschedules table created successfully!');

    // Verify the table was created
    const tables = db.prepare(`
      SELECT name FROM sqlite_master
      WHERE type='table' AND name='reschedules'
    `).all();

    if (tables.length > 0) {
      console.log('✅ Verification: reschedules table exists in database');
    } else {
      console.log('❌ Verification failed: reschedules table not found');
    }

    db.close();

  } catch (error) {
    console.error('❌ Error creating reschedules table:', error);
    process.exit(1);
  }
}

createReschedulesTable()
  .then(() => {
    console.log('🎉 Migration completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  });