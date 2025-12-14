
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function run() {
    console.log('Connecting to database...');
    const connection = await mysql.createConnection(process.env.DATABASE_URL);

    try {
        console.log('Altering calendar_watch_channels table...');
        await connection.query('ALTER TABLE calendar_watch_channels MODIFY expiration BIGINT NOT NULL');
        console.log('✅ Successfully changed expiration column to BIGINT');
    } catch (error) {
        console.error('❌ Error altering table:', error);
    } finally {
        await connection.end();
    }
}

run();
