import { config } from 'dotenv';
import pg from 'pg';

config();

const { Pool } = pg;

async function verifyDatabaseStructure() {
  console.log('🔍 Verifying PostgreSQL Database Structure...\n');

  if (!process.env.DATABASE_URL) {
    console.log('❌ DATABASE_URL is not set!');
    process.exit(1);
  }

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL
  });

  try {
    const client = await pool.connect();
    console.log('✅ Connected to PostgreSQL database');

    // Check PostgreSQL version
    const versionResult = await client.query('SELECT version()');
    const version = versionResult.rows[0].version.split(' ')[1];
    console.log(`📊 PostgreSQL Version: ${version}`);

    // Get all tables
    const tablesResult = await client.query(`
      SELECT
        schemaname,
        tablename,
        tableowner
      FROM pg_tables
      WHERE schemaname = 'public'
      ORDER BY tablename
    `);

    console.log(`\n📋 Database contains ${tablesResult.rows.length} tables:`);

    // Categorize tables
    const tableCategories = {
      core: ['session', 'users', 'bookings', 'expenses', 'configurations'],
      cdl: [],
      hr: [],
      analytics: ['ad_spends', 'sales_reports', 'daily_income', 'revenue_goals'],
      customer: ['reviews', 'feedbacks', 'follow_ups', 'customer_tickets'],
      operations: ['notes', 'tasks', 'infrastructure_issues', 'infrastructure_issue_comments'],
      system: ['activity_logs', 'notifications', 'login_tracker', 'refund_requests', 'reschedules', 'google_tokens'],
      leave: [],
      other: []
    };

    const allTables = tablesResult.rows.map(row => row.tablename);

    // Categorize each table
    allTables.forEach(table => {
      if (table.startsWith('cdl_')) {
        tableCategories.cdl.push(table);
      } else if (table.includes('leave') || table.includes('payroll') || table.includes('employee') ||
                 table.includes('commission') || table.includes('overtime') || table.includes('payslip')) {
        tableCategories.hr.push(table);
      } else if (!Object.values(tableCategories).flat().includes(table)) {
        // Find the category this table belongs to
        let found = false;
        for (const [category, tables] of Object.entries(tableCategories)) {
          if (tables.includes(table)) {
            found = true;
            break;
          }
        }
        if (!found) {
          tableCategories.other.push(table);
        }
      }
    });

    // Display categorized tables
    for (const [category, tables] of Object.entries(tableCategories)) {
      if (tables.length > 0) {
        console.log(`\n📦 ${category.toUpperCase()} Tables (${tables.length}):`);
        tables.forEach(table => {
          console.log(`   ✅ ${table}`);
        });
      }
    }

    // Verify CDL schema in detail
    if (tableCategories.cdl.length > 0) {
      console.log('\n🎯 CDL Schema Analysis:');

      // Check CDL links structure
      const cdlLinksColumns = await client.query(`
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_name = 'cdl_links'
        ORDER BY ordinal_position
      `);

      console.log('\n📊 CDL Links table structure:');
      cdlLinksColumns.rows.forEach(col => {
        const nullable = col.is_nullable === 'YES' ? '(nullable)' : '(required)';
        const defaultVal = col.column_default ? ` [default: ${col.column_default}]` : '';
        console.log(`   • ${col.column_name}: ${col.data_type} ${nullable}${defaultVal}`);
      });

      // Check relationships
      const cdlConstraints = await client.query(`
        SELECT
          tc.constraint_name,
          tc.table_name,
          kcu.column_name,
          ccu.table_name AS foreign_table_name,
          ccu.column_name AS foreign_column_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
        WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_name LIKE 'cdl_%'
        ORDER BY tc.table_name, tc.constraint_name
      `);

      if (cdlConstraints.rows.length > 0) {
        console.log('\n🔗 CDL Foreign Key Relationships:');
        cdlConstraints.rows.forEach(fk => {
          console.log(`   ${fk.table_name}.${fk.column_name} → ${fk.foreign_table_name}.${fk.foreign_column_name}`);
        });
      }
    }

    // Check indexes
    const indexesResult = await client.query(`
      SELECT
        schemaname,
        tablename,
        indexname,
        indexdef
      FROM pg_indexes
      WHERE schemaname = 'public'
      AND indexname NOT LIKE '%pkey'
      ORDER BY tablename, indexname
    `);

    console.log(`\n🔍 Database Indexes (${indexesResult.rows.length}):`);
    let currentTable = '';
    indexesResult.rows.forEach(idx => {
      if (idx.tablename !== currentTable) {
        console.log(`\n   📋 ${idx.tablename}:`);
        currentTable = idx.tablename;
      }
      console.log(`      • ${idx.indexname}`);
    });

    // Verify sample data
    console.log('\n📊 Data Verification:');

    const dataTables = [
      'users',
      'configurations',
      'leave_types',
      'cdl_themes',
      'cdl_cakes',
      'cdl_decorations',
      'cdl_coupons'
    ];

    for (const table of dataTables) {
      if (allTables.includes(table)) {
        try {
          const count = await client.query(`SELECT COUNT(*) FROM ${table}`);
          const hasData = parseInt(count.rows[0].count) > 0;
          console.log(`   ${hasData ? '✅' : '⚠️ '} ${table}: ${count.rows[0].count} records`);

          // Show sample data for key tables
          if (hasData && ['cdl_themes', 'cdl_cakes', 'cdl_decorations'].includes(table)) {
            const sample = await client.query(`SELECT name, price FROM ${table} LIMIT 2`);
            sample.rows.forEach(row => {
              console.log(`      → ${row.name} (₹${row.price})`);
            });
          }
        } catch (error) {
          console.log(`   ❌ ${table}: Error checking data - ${error.message}`);
        }
      }
    }

    // Check for CDL submissions and bookings
    const bookingsCount = await client.query('SELECT COUNT(*) FROM bookings');
    const submissionsCount = await client.query('SELECT COUNT(*) FROM cdl_submissions');
    const linksCount = await client.query('SELECT COUNT(*) FROM cdl_links');

    console.log('\n🎯 CDL Workflow Status:');
    console.log(`   📝 Bookings: ${bookingsCount.rows[0].count}`);
    console.log(`   🔗 CDL Links: ${linksCount.rows[0].count}`);
    console.log(`   📋 CDL Submissions: ${submissionsCount.rows[0].count}`);

    if (parseInt(submissionsCount.rows[0].count) > 0) {
      const sampleSubmission = await client.query(`
        SELECT
          customer_name,
          final_amount_to_pay,
          payment_status,
          selected_cakes,
          selected_decorations
        FROM cdl_submissions
        LIMIT 1
      `);

      if (sampleSubmission.rows.length > 0) {
        const submission = sampleSubmission.rows[0];
        console.log('\n   📄 Sample Submission:');
        console.log(`      Customer: ${submission.customer_name}`);
        console.log(`      Amount: ₹${submission.final_amount_to_pay}`);
        console.log(`      Status: ${submission.payment_status}`);

        if (submission.selected_cakes) {
          try {
            const cakes = JSON.parse(submission.selected_cakes);
            console.log(`      Cakes: ${cakes.map(c => c.name).join(', ')}`);
          } catch (e) {
            console.log(`      Cakes: ${submission.selected_cakes.substring(0, 50)}...`);
          }
        }
      }
    }

    // Check extensions
    const extensionsResult = await client.query(`
      SELECT extname FROM pg_extension
      WHERE extname IN ('uuid-ossp', 'pgcrypto')
    `);

    console.log('\n🔧 PostgreSQL Extensions:');
    const extensions = extensionsResult.rows.map(row => row.extname);
    const requiredExtensions = ['uuid-ossp'];

    requiredExtensions.forEach(ext => {
      const installed = extensions.includes(ext);
      console.log(`   ${installed ? '✅' : '❌'} ${ext}`);
      if (!installed) {
        console.log(`      Run: CREATE EXTENSION IF NOT EXISTS "${ext}";`);
      }
    });

    // Database size and statistics
    const dbSizeResult = await client.query(`
      SELECT
        pg_database.datname,
        pg_size_pretty(pg_database_size(pg_database.datname)) AS size
      FROM pg_database
      WHERE datname = current_database()
    `);

    if (dbSizeResult.rows.length > 0) {
      console.log(`\n💾 Database Size: ${dbSizeResult.rows[0].size}`);
    }

    client.release();
    await pool.end();

    console.log('\n✅ Database structure verification completed!');

    // Summary and recommendations
    console.log('\n📋 Summary:');
    console.log(`   • Total tables: ${allTables.length}`);
    console.log(`   • CDL tables: ${tableCategories.cdl.length}`);
    console.log(`   • Core tables: ${tableCategories.core.length}`);
    console.log(`   • HR tables: ${tableCategories.hr.length}`);
    console.log(`   • Indexes created: ${indexesResult.rows.length}`);

    const missingTables = [];
    const expectedCDLTables = ['cdl_links', 'cdl_themes', 'cdl_cakes', 'cdl_decorations', 'cdl_submissions', 'cdl_coupons'];
    expectedCDLTables.forEach(table => {
      if (!allTables.includes(table)) {
        missingTables.push(table);
      }
    });

    if (missingTables.length > 0) {
      console.log('\n⚠️  Missing CDL tables:');
      missingTables.forEach(table => console.log(`   • ${table}`));
      console.log('\nRun the migration script to create missing tables.');
    } else {
      console.log('\n✅ All expected CDL tables are present');
    }

    console.log('\n🎯 Ready for Production:');
    const readyForProduction = allTables.length >= 30 &&
                               tableCategories.cdl.length >= 6 &&
                               missingTables.length === 0;
    console.log(`   ${readyForProduction ? '✅' : '❌'} Database is ${readyForProduction ? 'ready' : 'NOT ready'} for CDL workflow`);

  } catch (error) {
    console.error('❌ Verification failed:', error);

    if (error.code === 'ECONNREFUSED') {
      console.log('\n🔧 PostgreSQL server is not running.');
    } else if (error.code === 'ENOTFOUND') {
      console.log('\n🔧 Database host not found.');
    } else if (error.message.includes('authentication failed')) {
      console.log('\n🔧 Authentication failed.');
    }

    await pool.end();
    process.exit(1);
  }
}

// Execute verification
verifyDatabaseStructure().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
