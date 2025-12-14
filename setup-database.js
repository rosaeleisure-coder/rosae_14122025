import pg from 'pg';
import { config } from 'dotenv';

config();

const { Pool } = pg;

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function checkAndCreateTables() {
  const client = await pool.connect();

  try {
    console.log('🔍 Checking database connection...');

    // Test connection
    const result = await client.query('SELECT NOW()');
    console.log('✅ Connected to PostgreSQL at:', result.rows[0].now);

    // Check existing tables
    console.log('\n📋 Checking existing tables...');
    const tablesResult = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);

    const existingTables = tablesResult.rows.map(row => row.table_name);
    console.log('Existing tables:', existingTables);

    // List of required tables based on the schema
    const requiredTables = [
      'session',
      'users',
      'bookings',
      'expenses',
      'ad_spends',
      'leave_applications',
      'leave_types',
      'leave_balances',
      'notifications',
      'activity_logs',
      'calendar_events',
      'sales_reports',
      'revenue_goals',
      'daily_income',
      'customer_tickets',
      'reviews',
      'lead_infos',
      'feedbacks',
      'follow_ups',
      'configurations',
      'login_tracker',
      'refund_requests',
      'reschedules',
      'google_tokens',
      'notes',
      'infrastructure_issues',
      'tasks',
      'infrastructure_issue_comments',
      'employee_profiles',
      'payroll_settings',
      'employee_payroll_settings',
      'commission_rules',
      'commissions',
      'overtime_requests',
      'payslips',
      'payslip_items',
      'payslip_downloads',
      'employee_monthly_adjustments',
      'cdl_links',
      'cdl_themes',
      'cdl_cakes',
      'cdl_decorations',
      'cdl_submissions'
    ];

    const missingTables = requiredTables.filter(table => !existingTables.includes(table));

    if (missingTables.length === 0) {
      console.log('✅ All required tables exist!');
    } else {
      console.log('❌ Missing tables:', missingTables);
      console.log('\n🚀 Creating missing tables...');

      // Create all tables in the correct order
      await createAllTables(client);

      console.log('✅ All tables created successfully!');
    }

    // Verify final table count
    const finalTablesResult = await client.query(`
      SELECT COUNT(*) as count
      FROM information_schema.tables
      WHERE table_schema = 'public';
    `);

    console.log(`\n📊 Total tables in database: ${finalTablesResult.rows[0].count}`);

  } catch (error) {
    console.error('❌ Error:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

async function createAllTables(client) {
  // Create tables in order (respecting dependencies)

  // Session table first
  await client.query(`
    CREATE TABLE IF NOT EXISTS session (
      sid VARCHAR NOT NULL COLLATE "default",
      sess JSON NOT NULL,
      expire TIMESTAMP(6) NOT NULL,
      CONSTRAINT session_pkey PRIMARY KEY (sid)
    );
    CREATE INDEX IF NOT EXISTS IDX_session_expire ON session (expire);
  `);
  console.log('✓ Created session table');

  // Users table
  await client.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      first_name TEXT,
      last_name TEXT,
      profile_image_url TEXT,
      password_hash TEXT,
      role TEXT DEFAULT 'user',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  console.log('✓ Created users table');

  // Bookings table
  await client.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      theatre_name TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      guests INTEGER NOT NULL,
      customer_name TEXT NOT NULL,
      phone_number TEXT,
      age INTEGER,
      total_amount REAL NOT NULL DEFAULT 0,
      cash_amount REAL NOT NULL DEFAULT 0,
      upi_amount REAL NOT NULL DEFAULT 0,
      snacks_amount REAL NOT NULL DEFAULT 0,
      snacks_cash REAL NOT NULL DEFAULT 0,
      snacks_upi REAL NOT NULL DEFAULT 0,
      booking_date TEXT NOT NULL,
      is_eighteen_plus INTEGER NOT NULL DEFAULT 1,
      eighteen_plus_reason TEXT,
      eighteen_plus_description TEXT,
      visited INTEGER NOT NULL DEFAULT 1,
      visited_reason TEXT,
      visited_description TEXT,
      repeat_count INTEGER NOT NULL DEFAULT 0,
      created_by TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      refund_status TEXT DEFAULT 'none',
      refund_amount REAL NOT NULL DEFAULT 0,
      refund_reason TEXT,
      refunded_at TEXT,
      refund_requested_by TEXT,
      refund_approved_by TEXT,
      review_flag INTEGER NOT NULL DEFAULT 0,
      cdl_link_id TEXT,
      cdl_completed INTEGER NOT NULL DEFAULT 0,
      cdl_submission_id TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_bookings_booking_date ON bookings(booking_date);
    CREATE INDEX IF NOT EXISTS idx_bookings_customer_name ON bookings(customer_name);
    CREATE INDEX IF NOT EXISTS idx_bookings_phone_number ON bookings(phone_number);
  `);
  console.log('✓ Created bookings table');

  // Expenses table
  await client.query(`
    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      expense_date TEXT NOT NULL,
      paid_cash REAL,
      paid_upi REAL,
      paid_via TEXT,
      creator_name TEXT,
      created_by TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_expenses_expense_date ON expenses(expense_date);
    CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);
  `);
  console.log('✓ Created expenses table');

  // Ad Spends table
  await client.query(`
    CREATE TABLE IF NOT EXISTS ad_spends (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      platform TEXT NOT NULL,
      campaign_name TEXT,
      ad_set_name TEXT,
      ad_name TEXT,
      ad_spend REAL NOT NULL,
      total_leads INTEGER,
      good_leads INTEGER,
      bad_leads INTEGER,
      sales_count INTEGER,
      revenue REAL,
      impressions INTEGER,
      clicks INTEGER,
      created_by TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  console.log('✓ Created ad_spends table');

  // Leave Types table (before leave_applications due to dependency)
  await client.query(`
    CREATE TABLE IF NOT EXISTS leave_types (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      default_annual INTEGER,
      active INTEGER NOT NULL DEFAULT 1
    );
  `);
  console.log('✓ Created leave_types table');

  // Leave Applications table
  await client.query(`
    CREATE TABLE IF NOT EXISTS leave_applications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      leave_type TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      partial_day INTEGER,
      reason TEXT NOT NULL,
      keys_holder_id TEXT,
      keys_holder_name TEXT,
      coverage_by_id TEXT,
      coverage_by_name TEXT,
      attach_document_url TEXT,
      comp_off_used INTEGER NOT NULL DEFAULT 0,
      status TEXT DEFAULT 'pending',
      override_one_day_rule INTEGER NOT NULL DEFAULT 0,
      override_reason TEXT,
      reviewed_by TEXT,
      reviewed_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_leave_applications_user_id ON leave_applications(user_id);
    CREATE INDEX IF NOT EXISTS idx_leave_applications_status ON leave_applications(status);
  `);
  console.log('✓ Created leave_applications table');

  // Leave Balances table
  await client.query(`
    CREATE TABLE IF NOT EXISTS leave_balances (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      leave_type_code TEXT NOT NULL,
      year INTEGER NOT NULL,
      allocated REAL NOT NULL DEFAULT 0,
      used REAL NOT NULL DEFAULT 0,
      carried_over REAL NOT NULL DEFAULT 0
    );
  `);
  console.log('✓ Created leave_balances table');

  // Continue with remaining tables...
  const remainingTables = [
    {
      name: 'notifications',
      sql: `
        CREATE TABLE IF NOT EXISTS notifications (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          title TEXT NOT NULL,
          body TEXT NOT NULL,
          type TEXT NOT NULL,
          is_read INTEGER NOT NULL DEFAULT 0,
          related_type TEXT,
          related_id TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
        CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
      `
    },
    {
      name: 'activity_logs',
      sql: `
        CREATE TABLE IF NOT EXISTS activity_logs (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          action TEXT NOT NULL,
          resource_type TEXT NOT NULL,
          resource_id TEXT,
          details TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs(user_id);
        CREATE INDEX IF NOT EXISTS idx_activity_logs_resource_type ON activity_logs(resource_type);
      `
    },
    {
      name: 'calendar_events',
      sql: `
        CREATE TABLE IF NOT EXISTS calendar_events (
          id TEXT PRIMARY KEY,
          booking_id TEXT,
          title TEXT NOT NULL,
          description TEXT,
          start_time TIMESTAMP NOT NULL,
          end_time TIMESTAMP NOT NULL,
          location TEXT,
          status TEXT DEFAULT 'active',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'sales_reports',
      sql: `
        CREATE TABLE IF NOT EXISTS sales_reports (
          id TEXT PRIMARY KEY,
          report_date TEXT NOT NULL,
          total_revenue REAL NOT NULL DEFAULT 0,
          food_sales REAL NOT NULL DEFAULT 0,
          screen_sales REAL NOT NULL DEFAULT 0,
          total_bookings INTEGER NOT NULL DEFAULT 0,
          total_guests INTEGER NOT NULL DEFAULT 0,
          avg_booking_value REAL NOT NULL DEFAULT 0,
          created_by TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'revenue_goals',
      sql: `
        CREATE TABLE IF NOT EXISTS revenue_goals (
          id TEXT PRIMARY KEY,
          month TEXT NOT NULL,
          goal_amount REAL NOT NULL,
          created_by TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'daily_income',
      sql: `
        CREATE TABLE IF NOT EXISTS daily_income (
          id TEXT PRIMARY KEY,
          date TEXT NOT NULL,
          number_of_shows INTEGER NOT NULL,
          cash_received REAL NOT NULL DEFAULT 0,
          upi_received REAL NOT NULL DEFAULT 0,
          other_payments REAL NOT NULL DEFAULT 0,
          notes TEXT,
          adjusted_shows INTEGER,
          adjusted_revenue REAL,
          refund_total REAL,
          created_by TEXT,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_daily_income_date ON daily_income(date);
      `
    },
    {
      name: 'customer_tickets',
      sql: `
        CREATE TABLE IF NOT EXISTS customer_tickets (
          id TEXT PRIMARY KEY,
          booking_id TEXT NOT NULL,
          reason TEXT NOT NULL,
          notes TEXT,
          time_slot TEXT,
          status TEXT DEFAULT 'open',
          created_by TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          deleted_at TIMESTAMP
        );
      `
    },
    {
      name: 'reviews',
      sql: `
        CREATE TABLE IF NOT EXISTS reviews (
          id TEXT PRIMARY KEY,
          booking_id TEXT NOT NULL,
          phone TEXT NOT NULL,
          name TEXT NOT NULL,
          token TEXT UNIQUE NOT NULL,
          status TEXT DEFAULT 'pending',
          requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          submitted_at TIMESTAMP,
          verified_at TIMESTAMP,
          verification_method TEXT,
          gmaps_place_id TEXT,
          gmaps_review_id TEXT,
          note TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_reviews_booking_id ON reviews(booking_id);
        CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(status);
      `
    },
    {
      name: 'lead_infos',
      sql: `
        CREATE TABLE IF NOT EXISTS lead_infos (
          id TEXT PRIMARY KEY,
          date TEXT NOT NULL,
          shift TEXT NOT NULL,
          source TEXT NOT NULL,
          total_leads INTEGER NOT NULL DEFAULT 0,
          good_leads INTEGER NOT NULL DEFAULT 0,
          bad_leads INTEGER NOT NULL DEFAULT 0,
          calls_made INTEGER NOT NULL DEFAULT 0,
          description TEXT,
          created_by TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'feedbacks',
      sql: `
        CREATE TABLE IF NOT EXISTS feedbacks (
          id TEXT PRIMARY KEY,
          booking_id TEXT NOT NULL,
          booking_date TEXT,
          time_slot TEXT,
          theatre_name TEXT,
          customer_name TEXT,
          phone_number TEXT,
          collected INTEGER NOT NULL DEFAULT 0,
          reason TEXT,
          created_by TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'follow_ups',
      sql: `
        CREATE TABLE IF NOT EXISTS follow_ups (
          id TEXT PRIMARY KEY,
          booking_id TEXT NOT NULL,
          customer_name TEXT NOT NULL,
          phone_number TEXT NOT NULL,
          reason TEXT NOT NULL,
          type TEXT NOT NULL,
          status TEXT DEFAULT 'pending',
          due_at TIMESTAMP,
          completed_at TIMESTAMP,
          notified_overdue_at TIMESTAMP,
          created_by TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_follow_ups_status ON follow_ups(status);
        CREATE INDEX IF NOT EXISTS idx_follow_ups_due_at ON follow_ups(due_at);
      `
    },
    {
      name: 'configurations',
      sql: `
        CREATE TABLE IF NOT EXISTS configurations (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_by TEXT,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'login_tracker',
      sql: `
        CREATE TABLE IF NOT EXISTS login_tracker (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          email TEXT NOT NULL,
          login_time TIMESTAMP NOT NULL,
          logout_time TIMESTAMP,
          session_duration_sec INTEGER,
          device_type TEXT,
          user_agent TEXT,
          ip_address TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'refund_requests',
      sql: `
        CREATE TABLE IF NOT EXISTS refund_requests (
          id TEXT PRIMARY KEY,
          booking_id TEXT NOT NULL,
          amount REAL NOT NULL,
          reason TEXT NOT NULL,
          status TEXT DEFAULT 'pending',
          requested_by TEXT,
          approved_by TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'reschedules',
      sql: `
        CREATE TABLE IF NOT EXISTS reschedules (
          id TEXT PRIMARY KEY,
          booking_id TEXT NOT NULL,
          old_date TEXT NOT NULL,
          old_time_slot TEXT NOT NULL,
          new_date TEXT NOT NULL,
          new_time_slot TEXT NOT NULL,
          reason TEXT,
          created_by TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'google_tokens',
      sql: `
        CREATE TABLE IF NOT EXISTS google_tokens (
          id TEXT PRIMARY KEY,
          access_token TEXT NOT NULL,
          refresh_token TEXT,
          expiry_date INTEGER,
          token_type TEXT DEFAULT 'Bearer',
          scope TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'notes',
      sql: `
        CREATE TABLE IF NOT EXISTS notes (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          reminder_date TEXT,
          status TEXT DEFAULT 'active',
          created_by TEXT,
          assigned_employees TEXT,
          booking_id TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'infrastructure_issues',
      sql: `
        CREATE TABLE IF NOT EXISTS infrastructure_issues (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          customer_details TEXT,
          assigned_employee TEXT,
          expected_completion_date TEXT,
          status TEXT DEFAULT 'open',
          root_cause TEXT,
          resolution_steps TEXT,
          created_by TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'tasks',
      sql: `
        CREATE TABLE IF NOT EXISTS tasks (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          description TEXT,
          assigned_users TEXT,
          status TEXT DEFAULT 'pending',
          notes TEXT,
          date TEXT,
          created_by TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'infrastructure_issue_comments',
      sql: `
        CREATE TABLE IF NOT EXISTS infrastructure_issue_comments (
          id TEXT PRIMARY KEY,
          issue_id TEXT NOT NULL,
          comment TEXT NOT NULL,
          created_by TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'employee_profiles',
      sql: `
        CREATE TABLE IF NOT EXISTS employee_profiles (
          id TEXT PRIMARY KEY,
          user_id TEXT UNIQUE NOT NULL,
          designation TEXT,
          role_title TEXT,
          doj TEXT,
          ctc_annual REAL,
          pan TEXT,
          uan TEXT,
          pf_number TEXT,
          bank_account_name TEXT,
          bank_account_number TEXT,
          ifsc TEXT,
          bank_name TEXT,
          branch TEXT,
          documents_json TEXT,
          active INTEGER NOT NULL DEFAULT 1,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_employee_profiles_user_id ON employee_profiles(user_id);
      `
    },
    {
      name: 'payroll_settings',
      sql: `
        CREATE TABLE IF NOT EXISTS payroll_settings (
          id TEXT PRIMARY KEY,
          basic_percent REAL,
          basic_amount_monthly REAL,
          hra_percent REAL,
          allowance_percent REAL,
          lta_percent REAL,
          pf_percent REAL,
          professional_tax_amount REAL,
          rounding_mode TEXT DEFAULT 'round',
          rounding_to INTEGER DEFAULT 1,
          ot_rate_per_hour REAL,
          ot_rate_per_half_hour REAL,
          ot_daily_cap REAL,
          ot_monthly_cap REAL,
          is_active INTEGER NOT NULL DEFAULT 1,
          created_by TEXT,
          updated_by TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'employee_payroll_settings',
      sql: `
        CREATE TABLE IF NOT EXISTS employee_payroll_settings (
          id TEXT PRIMARY KEY,
          employee_id TEXT NOT NULL,
          basic_percent REAL,
          basic_amount_monthly REAL,
          hra_percent REAL,
          allowance_percent REAL,
          lta_percent REAL,
          pf_percent REAL,
          professional_tax_amount REAL,
          rounding_mode TEXT DEFAULT 'round',
          rounding_to INTEGER DEFAULT 1,
          ot_rate_per_hour REAL,
          ot_rate_per_half_hour REAL,
          ot_daily_cap REAL,
          ot_monthly_cap REAL,
          created_by TEXT,
          updated_by TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'commission_rules',
      sql: `
        CREATE TABLE IF NOT EXISTS commission_rules (
          id TEXT PRIMARY KEY,
          employee_id TEXT NOT NULL,
          threshold_type TEXT NOT NULL,
          threshold_value REAL NOT NULL,
          percentage REAL NOT NULL,
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'commissions',
      sql: `
        CREATE TABLE IF NOT EXISTS commissions (
          id TEXT PRIMARY KEY,
          employee_id TEXT NOT NULL,
          month TEXT NOT NULL,
          amount REAL NOT NULL,
          description TEXT,
          date TEXT NOT NULL,
          type TEXT NOT NULL,
          rule_id TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'overtime_requests',
      sql: `
        CREATE TABLE IF NOT EXISTS overtime_requests (
          id TEXT PRIMARY KEY,
          employee_id TEXT NOT NULL,
          month TEXT NOT NULL,
          hours REAL NOT NULL,
          reason TEXT NOT NULL,
          status TEXT DEFAULT 'pending',
          approved_hours REAL,
          amount REAL,
          approved_by TEXT,
          approved_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'payslips',
      sql: `
        CREATE TABLE IF NOT EXISTS payslips (
          id TEXT PRIMARY KEY,
          employee_id TEXT NOT NULL,
          month TEXT NOT NULL,
          version INTEGER NOT NULL DEFAULT 1,
          gross_earnings REAL NOT NULL,
          total_deductions REAL NOT NULL,
          net_pay REAL NOT NULL,
          net_pay_words TEXT,
          rounding_adjustment REAL NOT NULL DEFAULT 0,
          file_path TEXT,
          created_by TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_payslips_employee_id ON payslips(employee_id);
        CREATE INDEX IF NOT EXISTS idx_payslips_month ON payslips(month);
      `
    },
    {
      name: 'payslip_items',
      sql: `
        CREATE TABLE IF NOT EXISTS payslip_items (
          id TEXT PRIMARY KEY,
          payslip_id TEXT NOT NULL,
          category TEXT NOT NULL,
          label TEXT NOT NULL,
          amount REAL NOT NULL,
          meta TEXT
        );
      `
    },
    {
      name: 'payslip_downloads',
      sql: `
        CREATE TABLE IF NOT EXISTS payslip_downloads (
          id TEXT PRIMARY KEY,
          payslip_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          downloaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'employee_monthly_adjustments',
      sql: `
        CREATE TABLE IF NOT EXISTS employee_monthly_adjustments (
          id TEXT PRIMARY KEY,
          employee_id TEXT NOT NULL,
          month TEXT NOT NULL,
          overtime_allowance REAL NOT NULL DEFAULT 0,
          leaves_days REAL NOT NULL DEFAULT 0,
          lop_days REAL NOT NULL DEFAULT 0,
          basic_amount REAL NOT NULL DEFAULT 0,
          commission_amount REAL NOT NULL DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'cdl_links',
      sql: `
        CREATE TABLE IF NOT EXISTS cdl_links (
          id TEXT PRIMARY KEY,
          token TEXT UNIQUE NOT NULL,
          booking_id TEXT NOT NULL,
          total_points INTEGER NOT NULL DEFAULT 0,
          theme_points INTEGER NOT NULL DEFAULT 0,
          cake_points INTEGER NOT NULL DEFAULT 0,
          decoration_points INTEGER NOT NULL DEFAULT 0,
          status TEXT DEFAULT 'active',
          expires_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'cdl_themes',
      sql: `
        CREATE TABLE IF NOT EXISTS cdl_themes (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          price REAL NOT NULL DEFAULT 0,
          image_url TEXT,
          is_active INTEGER NOT NULL DEFAULT 1,
          selection_count INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'cdl_cakes',
      sql: `
        CREATE TABLE IF NOT EXISTS cdl_cakes (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          price REAL NOT NULL DEFAULT 0,
          category TEXT,
          image_url TEXT,
          images TEXT,
          is_active INTEGER NOT NULL DEFAULT 1,
          selection_count INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'cdl_decorations',
      sql: `
        CREATE TABLE IF NOT EXISTS cdl_decorations (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          price REAL NOT NULL DEFAULT 0,
          image_url TEXT,
          images TEXT,
          is_active INTEGER NOT NULL DEFAULT 1,
          selection_count INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    },
    {
      name: 'cdl_submissions',
      sql: `
        CREATE TABLE IF NOT EXISTS cdl_submissions (
          id TEXT PRIMARY KEY,
          cdl_link_id TEXT NOT NULL,
          booking_id TEXT NOT NULL,
          customer_name TEXT NOT NULL,
          customer_phone TEXT,
          selected_theme_id TEXT,
          selected_theme_price REAL DEFAULT 0,
          theme_points_used INTEGER DEFAULT 0,
          selected_cakes TEXT,
          cakes_subtotal REAL DEFAULT 0,
          cake_points_used INTEGER DEFAULT 0,
          selected_decorations TEXT,
          decorations_subtotal REAL DEFAULT 0,
          decoration_points_used INTEGER DEFAULT 0,
          custom_requests TEXT,
          total_points_used INTEGER DEFAULT 0,
          subtotal_amount REAL DEFAULT 0,
          coupon_discount REAL DEFAULT 0,
          final_amount_to_pay REAL DEFAULT 0,
          payment_status TEXT DEFAULT 'pending',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    }
  ];

  // Create remaining tables
  for (const table of remainingTables) {
    await client.query(table.sql);
    console.log(`✓ Created ${table.name} table`);
  }

  // Insert default data
  await client.query(`
    INSERT INTO users (id, email, first_name, last_name, role, active)
    VALUES ('admin-001', 'admin@rosae.com', 'Admin', 'User', 'admin', 1)
    ON CONFLICT (email) DO NOTHING;
  `);

  await client.query(`
    INSERT INTO leave_types (id, code, name, default_annual, active) VALUES
      ('leave-001', 'PTO', 'Paid Time Off', 24, 1),
      ('leave-002', 'SICK', 'Sick Leave', 12, 1),
      ('leave-003', 'PERSONAL', 'Personal Leave', 5, 1),
      ('leave-004', 'COMP', 'Compensatory Off', 0, 1)
    ON CONFLICT (code) DO NOTHING;
  `);

  await client.query(`
    INSERT INTO configurations (key, value, updated_by) VALUES
      ('company_name', 'Rosae Theatre', 'admin-001'),
      ('theatre_capacity', '50', 'admin-001'),
      ('booking_advance_days', '30', 'admin-001'),
      ('min_age_restriction', '18', 'admin-001')
    ON CONFLICT (key) DO NOTHING;
  `);

  console.log('✓ Inserted default data');
}

// Run the setup
checkAndCreateTables()
  .then(() => {
    console.log('\n🎉 Database setup completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Database setup failed:', error);
    process.exit(1);
  });
