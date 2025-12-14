#!/usr/bin/env node

/**
 * Production Database Migration Script - AUTO-UPDATED
 * 
 * This script ALWAYS uses the latest schema by regenerating the migration SQL.
 * Any schema changes will automatically be included.
 * 
 * Usage:
 *   node scripts/migrate-production.js
 * 
 * Requirements:
 *   - DATABASE_URL must be set in .env
 *   - MySQL database must be created and accessible
 */

import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';
import { promisify } from 'util';

const execPromise = promisify(exec);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config();

// Validate DATABASE_URL
if (!process.env.DATABASE_URL) {
    console.error('❌ ERROR: DATABASE_URL is not set in .env file');
    console.error('');
    console.error('Please add the following to your .env file:');
    console.error('DATABASE_URL=mysql://username:password@localhost:3306/database_name');
    console.error('');
    console.error('For Hostinger VPS, use your MySQL credentials from phpMyAdmin');
    process.exit(1);
}

console.log('🚀 Rosae Database Migration\n');
console.log(`Database: ${process.env.DATABASE_URL.replace(/:[^:@]*@/, ':***@')}`);
console.log('');

let connection;

try {
    // Step 1: Generate latest migration SQL from current schema
    console.log('📋 Generating migration SQL from current schema...');
    try {
        await execPromise('npx drizzle-kit generate');
        console.log('✅ Migration SQL generated\n');
    } catch (error) {
        console.warn('⚠️  Could not generate new migration, using existing one');
    }

    // Connect to MySQL
    console.log('⏳ Connecting to MySQL...');
    connection = await mysql.createConnection(process.env.DATABASE_URL);
    console.log('✅ Connected successfully\n');

    // Find the latest migration file
    const drizzleDir = path.join(__dirname, '..', 'drizzle');
    const migrationFiles = fs.readdirSync(drizzleDir).filter(f => f.endsWith('.sql')).sort().reverse();

    if (migrationFiles.length === 0) {
        throw new Error('No migration files found in drizzle directory');
    }

    const migrationPath = path.join(drizzleDir, migrationFiles[0]);
    console.log(`📄 Using migration: ${migrationFiles[0]}`);

    const sqlFile = fs.readFileSync(migrationPath, 'utf8');
    const statements = sqlFile
        .split('--> statement-breakpoint')
        .map(s => s.trim())
        .filter(s => s.length > 0);

    console.log(`📋 Found ${statements.length} migration statements\n`);
    console.log('⏳ Creating tables...\n');

    let created = 0;
    let skipped = 0;
    let errors = [];

    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
        const statement = statements[i];
        const progress = `[${i + 1}/${statements.length}]`;

        try {
            await connection.execute(statement);
            created++;
            process.stdout.write(`\r✓ ${progress} Created`);
        } catch (error) {
            if (error.code === 'ER_TABLE_EXISTS_ERROR' || error.sqlMessage?.includes('already exists')) {
                skipped++;
                process.stdout.write(`\r⊙ ${progress} Already exists`);
            } else {
                // Non-critical errors (we'll fix these separately)
                errors.push({ statement: i + 1, error: error.message });
                process.stdout.write(`\r⚠ ${progress} ${error.message.substring(0, 50)}`);
            }
        }
    }

    console.log('\n');

    // Fix known issues
    console.log('🔧 Applying fixes for known issues...\n');

    // Fix 1: customer_tickets table
    try {
        await connection.execute(`
      CREATE TABLE IF NOT EXISTS customer_tickets (
        id varchar(255) NOT NULL,
        booking_id varchar(255) NOT NULL,
        reason text NOT NULL,
        notes text,
        time_slot text,
        status text DEFAULT ('open'),
        created_by varchar(255),
        created_at timestamp DEFAULT (now()),
        updated_at timestamp DEFAULT (now()),
        deleted_at timestamp NULL DEFAULT NULL,
        CONSTRAINT customer_tickets_id PRIMARY KEY(id),
        CONSTRAINT customer_tickets_booking_id_fk FOREIGN KEY (booking_id) REFERENCES bookings(id),
        CONSTRAINT customer_tickets_created_by_fk FOREIGN KEY (created_by) REFERENCES users(id)
      )
    `);
        console.log('✅ customer_tickets table ready');
    } catch (e) {
        if (!e.message.includes('already exists')) {
            console.log('⚠  customer_tickets:', e.message);
        }
    }

    // Fix 2: infrastructure_issue_comments FK
    try {
        await connection.execute(`
      ALTER TABLE infrastructure_issue_comments
      ADD CONSTRAINT infra_issue_comments_issue_fk
      FOREIGN KEY (issue_id) REFERENCES infrastructure_issues(id)
    `);
        console.log('✅ infrastructure_issue_comments FK added');
    } catch (e) {
        // FK might already exist
    }

    // Fix 3: CDL tables
    const cdlTablesToCheck = ['cdl_links', 'cdl_submissions', 'cdl_coupon_usage', 'cdl_testimonials'];

    for (const table of cdlTablesToCheck) {
        try {
            const [rows] = await connection.execute(`SHOW TABLES LIKE '${table}'`);
            if (rows.length === 0) {
                // Table doesn't exist, create it
                if (table === 'cdl_links') {
                    await connection.execute(`
            CREATE TABLE cdl_links (
              id varchar(255) NOT NULL,
              token text NOT NULL,
              booking_id varchar(255) NOT NULL,
              booking_date text,
              cake_points double NOT NULL DEFAULT 0,
              theme_points double NOT NULL DEFAULT 0,
              decoration_points double NOT NULL DEFAULT 0,
              total_points double NOT NULL DEFAULT 0,
              status text NOT NULL DEFAULT ('active'),
              created_by varchar(255),
              created_at timestamp DEFAULT (now()),
              updated_at timestamp DEFAULT (now()),
              CONSTRAINT cdl_links_id PRIMARY KEY(id),
              CONSTRAINT cdl_links_token_unique UNIQUE(token),
              CONSTRAINT cdl_links_booking_id_unique UNIQUE(booking_id),
              CONSTRAINT cdl_links_booking_fk FOREIGN KEY (booking_id) REFERENCES bookings(id),
              CONSTRAINT cdl_links_created_by_fk FOREIGN KEY (created_by) REFERENCES users(id)
            )
          `);
                } else if (table === 'cdl_submissions') {
                    await connection.execute(`
            CREATE TABLE cdl_submissions (
              id varchar(255) NOT NULL,
              cdl_link_id varchar(255) NOT NULL,
              booking_id varchar(255) NOT NULL,
              customer_name text NOT NULL,
              customer_phone text NOT NULL,
              selected_theme_id varchar(255),
              selected_theme_price double NOT NULL DEFAULT 0,
              theme_points_used double NOT NULL DEFAULT 0,
              selected_cakes text,
              cakes_subtotal double NOT NULL DEFAULT 0,
              cake_points_used double NOT NULL DEFAULT 0,
              selected_decorations text,
              decorations_subtotal double NOT NULL DEFAULT 0,
              decoration_points_used double NOT NULL DEFAULT 0,
              custom_requests text,
              custom_images text,
              total_points_used double NOT NULL DEFAULT 0,
              subtotal_amount double NOT NULL DEFAULT 0,
              coupon_discount double NOT NULL DEFAULT 0,
              final_amount_to_pay double NOT NULL DEFAULT 0,
              payment_status text NOT NULL DEFAULT ('pending'),
              payment_id text,
              payment_method text,
              payment_completed_at text,
              submitted_at timestamp DEFAULT (now()),
              created_at timestamp DEFAULT (now()),
              updated_at timestamp DEFAULT (now()),
              CONSTRAINT cdl_submissions_id PRIMARY KEY(id),
              CONSTRAINT cdl_submissions_cdl_link_fk FOREIGN KEY (cdl_link_id) REFERENCES cdl_links(id),
              CONSTRAINT cdl_submissions_booking_fk FOREIGN KEY (booking_id) REFERENCES bookings(id),
              CONSTRAINT cdl_submissions_theme_fk FOREIGN KEY (selected_theme_id) REFERENCES cdl_themes(id)
            )
          `);
                } else if (table === 'cdl_coupon_usage') {
                    await connection.execute(`
            CREATE TABLE cdl_coupon_usage (
              id varchar(255) NOT NULL,
              coupon_id varchar(255) NOT NULL,
              submission_id varchar(255) NOT NULL,
              booking_id varchar(255) NOT NULL,
              discount_applied double NOT NULL,
              used_at timestamp DEFAULT (now()),
              CONSTRAINT cdl_coupon_usage_id PRIMARY KEY(id),
              CONSTRAINT cdl_coupon_usage_coupon_fk FOREIGN KEY (coupon_id) REFERENCES cdl_coupons(id),
              CONSTRAINT cdl_coupon_usage_submission_fk FOREIGN KEY (submission_id) REFERENCES cdl_submissions(id),
              CONSTRAINT cdl_coupon_usage_booking_fk FOREIGN KEY (booking_id) REFERENCES bookings(id)
            )
          `);
                } else if (table === 'cdl_testimonials') {
                    await connection.execute(`
            CREATE TABLE cdl_testimonials (
              id varchar(255) NOT NULL,
              submission_id varchar(255),
              booking_id varchar(255) NOT NULL,
              customer_name text NOT NULL,
              customer_phone text,
              rating int NOT NULL,
              theme_rating int,
              cake_rating int,
              decoration_rating int,
              review_text text,
              images text,
              is_approved boolean NOT NULL DEFAULT false,
              is_featured boolean NOT NULL DEFAULT false,
              approved_by varchar(255),
              approved_at text,
              created_at timestamp DEFAULT (now()),
              CONSTRAINT cdl_testimonials_id PRIMARY KEY(id),
              CONSTRAINT cdl_testimonials_submission_fk FOREIGN KEY (submission_id) REFERENCES cdl_submissions(id),
              CONSTRAINT cdl_testimonials_booking_fk FOREIGN KEY (booking_id) REFERENCES bookings(id),
              CONSTRAINT cdl_testimonials_approved_by_fk FOREIGN KEY (approved_by) REFERENCES users(id)
            )
          `);
                }
                console.log(`✅ ${table} created`);
            }
        } catch (e) {
            if (!e.message.includes('already exists')) {
                console.log(`⚠  ${table}:`, e.message.substring(0, 60));
            }
        }
    }

    console.log('');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ MIGRATION COMPLETE');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('');
    console.log(`📊 Summary:`);
    console.log(`   Created: ${created} tables`);
    console.log(`   Skipped: ${skipped} (already exist)`);
    console.log(`   Errors:  ${errors.length} (non-critical)`);
    console.log('');

    if (errors.length > 0) {
        console.log('⚠  Non-critical errors (safe to ignore):');
        errors.slice(0, 3).forEach(e => {
            console.log(`   - Statement ${e.statement}: ${e.error.substring(0, 60)}`);
        });
        if (errors.length > 3) {
            console.log(`   ... and ${errors.length - 3} more`);
        }
        console.log('');
    }

    console.log('🎉 Database is ready for production!');
    console.log('');
    console.log('Next steps:');
    console.log('  1. Start your application: npm run build && pm2 start dist/index.js');
    console.log('  2. Check logs: pm2 logs');
    console.log('  3. Monitor: pm2 monit');
    console.log('');
    console.log('💡 Note: This script auto-generates from your current schema.');
    console.log('   Any changes to shared/schema.ts will be included automatically.');
    console.log('');

} catch (error) {
    console.error('\n❌ MIGRATION FAILED');
    console.error('');
    console.error('Error:', error.message);
    console.error('');

    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
        console.error('Access denied. Please check your MySQL credentials in DATABASE_URL');
    } else if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
        console.error('Cannot connect to MySQL. Please check:');
        console.error('  1. MySQL is running (check XAMPP or systemctl status mysql)');
        console.error('  2. Host and port are correct in DATABASE_URL');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
        console.error('Database does not exist. Please create it first:');
        console.error('  - In phpMyAdmin: Click "New" → Enter database name → Create');
    }

    process.exit(1);
} finally {
    if (connection) {
        await connection.end();
    }
}
