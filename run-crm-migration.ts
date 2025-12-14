import { db } from './server/db';
import { sql } from 'drizzle-orm';
import * as fs from 'fs';
import * as path from 'path';

async function runMigration() {
  console.log('Adding CRM fields to bookings table...');
  
  try {
    // Read the SQL migration file
    const migrationPath = path.join(__dirname, 'migrations', 'add-crm-fields.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf-8');
    
    // Split by semicolon and run each statement
    const statements = migrationSQL
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));
    
    for (const statement of statements) {
      console.log(`Executing: ${statement}`);
      await db.execute(sql.raw(statement));
    }
    
    console.log('✅ Successfully added CRM fields:');
    console.log('  - booking_type (TEXT)');
    console.log('  - customer_category (TEXT)');
    console.log('\\nYou can now use these fields to categorize bookings!');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

runMigration();
