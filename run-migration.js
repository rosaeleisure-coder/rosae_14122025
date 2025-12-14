import fs from 'fs';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('DATABASE_URL not set!');
  process.exit(1);
}

console.log('Connecting to MySQL...');
const connection = await mysql.createConnection(DATABASE_URL);

// Read the migration file
const sql = fs.readFileSync('drizzle/0000_mute_virginia_dare.sql', 'utf8');

// Split by statement breakpoint
const statements = sql.split('-->').map(s => s.trim()).filter(s => s && !s.startsWith('statement-breakpoint'));

console.log(`Executing ${statements.length} SQL statements...`);

let successCount = 0;
let errorCount = 0;

for (const statement of statements) {
  try {
    await connection.execute(statement);
    successCount++;
  } catch (error) {
    console.error(`Error executing statement:`, error.message);
    console.error(`Statement:`, statement.substring(0, 100));
    errorCount++;
  }
}

await connection.end();

console.log(`\n✅ Migration complete!`);
console.log(`   Success: ${successCount} statements`);
console.log(`   Errors: ${errorCount} statements`);

if (errorCount === 0) {
  console.log(`\n🎉 All tables created successfully!`);
}
