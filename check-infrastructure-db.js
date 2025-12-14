import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, 'rosae.db');
const db = new Database(dbPath);

try {
  console.log('Checking database tables...');
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  console.log('All tables:', tables.map(t => t.name));

  const infrastructureTable = tables.find(t => t.name === 'infrastructure_issues');
  if (infrastructureTable) {
    console.log('✅ infrastructure_issues table exists');

    // Check table structure
    const columns = db.prepare("PRAGMA table_info(infrastructure_issues)").all();
    console.log('Table structure:', columns.map(c => `${c.name} (${c.type})`));

    // Check if there are any records
    const count = db.prepare("SELECT COUNT(*) as count FROM infrastructure_issues").get();
    console.log(`Records in table: ${count.count}`);
  } else {
    console.log('❌ infrastructure_issues table does not exist');
  }
} catch (error) {
  console.error('Error checking database:', error.message);
} finally {
  db.close();
}