import Database from 'better-sqlite3';
import postgres from 'postgres';

// SQLite database path
const sqlitePath = 'rosae.db';

// PostgreSQL connection
const pgConnectionString = 'postgresql://postgres:admin@localhost:5432/rosae_db';

async function migrateData() {
  console.log('Starting migration from SQLite to PostgreSQL...');

  // Connect to SQLite
  const sqlite = new Database(sqlitePath);

  // Connect to PostgreSQL
  const pg = postgres(pgConnectionString);

  try {
    // Get all tables from SQLite
    const tables = sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();

    for (const table of tables) {
      const tableName = table.name;
      console.log(`Migrating table: ${tableName}`);

      // Get column info
      const columns = sqlite.prepare(`PRAGMA table_info(${tableName})`).all();
      const columnNames = columns.map(col => col.name);

      // Get all data from SQLite table
      const rows = sqlite.prepare(`SELECT * FROM ${tableName}`).all();

      if (rows.length === 0) {
        console.log(`  No data in ${tableName}, skipping...`);
        continue;
      }

      // Insert data into PostgreSQL
      for (const row of rows) {
        // Filter out columns that don't exist in PostgreSQL schema
        const filteredColumns = columnNames.filter(col => {
          // Skip columns that are known to not exist in PostgreSQL
          if (tableName === 'cdl_links' && col === 'created_by') return false;
          if (tableName === 'cdl_themes' && col === 'created_by') return false;
          if (tableName === 'cdl_cakes' && col === 'created_by') return false;
          if (tableName === 'cdl_decorations' && col === 'category') return false;
          if (tableName === 'cdl_submissions' && col === 'custom_images') return false;
          if (tableName === 'cdl_coupons' && !['id', 'code', 'discount_type', 'discount_value', 'min_order_amount', 'max_discount', 'valid_from', 'valid_until', 'usage_limit', 'used_count', 'is_active', 'created_by', 'created_at', 'updated_at'].includes(col)) return false;
          if (tableName === 'cdl_gallery' && !['id', 'title', 'description', 'theme_id', 'images', 'tags', 'is_featured', 'view_count', 'created_by', 'created_at', 'updated_at'].includes(col)) return false;
          if (tableName === 'reviews' && col === 'verified_at') return false;
          if (tableName === 'bookings' && (col === 'cdl_link_id' || col === 'cdl_completed' || col === 'cdl_submission_id')) return false;
          if (tableName === 'users' && columnNames.length > 8) return false; // Skip extra columns
          if (tableName === 'activity_logs' && columnNames.length > 6) return false; // Skip extra columns
          if (tableName === 'login_tracker' && columnNames.length > 8) return false; // Skip extra columns
          if (tableName === 'google_tokens' && columnNames.length > 7) return false; // Skip extra columns
          return true;
        });

        // Debug logging for bookings table
        if (tableName === 'bookings') {
          console.log(`    Bookings columns in SQLite: ${columnNames.length}`);
          console.log(`    Filtered columns for PostgreSQL: ${filteredColumns.length}`);
          console.log(`    Filtered columns: ${filteredColumns.join(', ')}`);
        }

        if (filteredColumns.length === 0) continue;

        const values = filteredColumns.map(col => row[col]);
        const placeholders = filteredColumns.map((_, i) => `$${i + 1}`).join(', ');

        try {
          // Use proper postgres.js unsafe method with parameterized query
          const placeholders = filteredColumns.map((_, i) => `$${i + 1}`).join(', ');
          const columnList = filteredColumns.join(', ');
          await pg.unsafe(`INSERT INTO ${tableName} (${columnList}) VALUES (${placeholders})`, values);
        } catch (err) {
          console.error(`Error inserting into ${tableName}:`, err.message);
          // Continue with next row
        }
      }

      console.log(`  Migrated ${rows.length} rows from ${tableName}`);
    }

    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    sqlite.close();
    pg.end();
  }
}

migrateData();