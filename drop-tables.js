import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const connection = await mysql.createConnection(process.env.DATABASE_URL);

// Get all tables
const [tables] = await connection.query('SHOW TABLES');
console.log('Existing tables:', tables.length);

// Drop all tables
if (tables.length > 0) {
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const table of tables) {
        const tableName = Object.values(table)[0];
        console.log(`Dropping ${tableName}...`);
        await connection.query(`DROP TABLE ${tableName}`);
    }
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('✅ All tables dropped');
} else {
    console.log('No tables to drop');
}

await connection.end();
