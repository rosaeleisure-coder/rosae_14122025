-- PostgreSQL migration script for Render deployment
-- This creates the basic tables needed for the theatre management system

-- Create sessions table for connect-pg-simple
CREATE TABLE IF NOT EXISTS "session" (
  "sid" varchar NOT NULL COLLATE "default",
  "sess" json NOT NULL,
  "expire" timestamp(6) NOT NULL
);

ALTER TABLE "session" ADD CONSTRAINT "session_pkey" PRIMARY KEY ("sid");
CREATE INDEX "IDX_session_expire" ON "session" ("expire");

-- Users table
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

-- Bookings table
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
  refund_status TEXT DEFAULT 'none',
  refund_amount REAL NOT NULL DEFAULT 0,
  refund_reason TEXT,
  refunded_at TEXT,
  refund_requested_by TEXT,
  refund_approved_by TEXT,
  review_flag INTEGER NOT NULL DEFAULT 0,
  cdl_link_id TEXT,
  cdl_completed INTEGER NOT NULL DEFAULT 0,
  cdl_submission_id TEXT,
  is_locked INTEGER NOT NULL DEFAULT 0,
  created_by TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Expenses table
CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  description TEXT NOT NULL,
  amount REAL NOT NULL,
  category TEXT NOT NULL,
  expense_date TEXT NOT NULL,
  creator_name TEXT,
  paid_cash REAL,
  paid_upi REAL,
  paid_via TEXT,
  created_by TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Daily income table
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

-- Other necessary tables (simplified versions)
CREATE TABLE IF NOT EXISTS leave_applications (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  leave_type TEXT NOT NULL DEFAULT 'PTO',
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  type TEXT DEFAULT 'leave',
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS configurations (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_by TEXT,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  phone TEXT,
  name TEXT,
  token TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  submitted_at TIMESTAMP,
  note TEXT
);

-- Insert default admin user
INSERT INTO users (id, email, first_name, last_name, role, active)
VALUES ('admin-001', 'admin@rosae.com', 'Admin', 'User', 'admin', 1)
ON CONFLICT (email) DO NOTHING;

-- Insert default configurations
INSERT INTO configurations (key, value) VALUES
('theatres', '["Theatre 1", "Theatre 2", "Theatre 3"]'),
('timeslots', '["10:00-13:00", "14:00-17:00", "18:00-21:00"]')
ON CONFLICT (key) DO NOTHING;

-- CDL Tables for PostgreSQL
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
   custom_images TEXT,
   total_points_used INTEGER DEFAULT 0,
   subtotal_amount REAL DEFAULT 0,
   coupon_discount REAL DEFAULT 0,
   final_amount_to_pay REAL DEFAULT 0,
   payment_status TEXT DEFAULT 'pending',
   payment_id TEXT,
   payment_method TEXT,
   payment_completed_at TEXT,
   submitted_at TEXT,
   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
   updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
   FOREIGN KEY (cdl_link_id) REFERENCES cdl_links(id),
   FOREIGN KEY (booking_id) REFERENCES bookings(id),
   FOREIGN KEY (selected_theme_id) REFERENCES cdl_themes(id)
 );

-- CDL Coupons - Discount codes
CREATE TABLE IF NOT EXISTS cdl_coupons (
   id TEXT PRIMARY KEY,
   code TEXT NOT NULL UNIQUE,
   discount_type TEXT NOT NULL DEFAULT 'percentage',
   discount_value REAL NOT NULL,
   min_order_amount REAL,
   max_discount REAL,
   valid_from TEXT NOT NULL,
   valid_until TEXT NOT NULL,
   usage_limit INTEGER,
   used_count INTEGER NOT NULL DEFAULT 0,
   is_active INTEGER NOT NULL DEFAULT 1,
   created_by TEXT,
   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
   updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
   FOREIGN KEY (created_by) REFERENCES users(id)
 );

-- CDL Coupon Usage Tracking
CREATE TABLE IF NOT EXISTS cdl_coupon_usage (
   id TEXT PRIMARY KEY,
   coupon_id TEXT NOT NULL,
   submission_id TEXT NOT NULL,
   booking_id TEXT NOT NULL,
   discount_applied REAL NOT NULL,
   used_at TEXT,
   FOREIGN KEY (coupon_id) REFERENCES cdl_coupons(id),
   FOREIGN KEY (submission_id) REFERENCES cdl_submissions(id),
   FOREIGN KEY (booking_id) REFERENCES bookings(id)
 );

-- CDL Testimonials - Customer Reviews
CREATE TABLE IF NOT EXISTS cdl_testimonials (
   id TEXT PRIMARY KEY,
   submission_id TEXT,
   booking_id TEXT NOT NULL,
   customer_name TEXT NOT NULL,
   customer_phone TEXT,
   rating INTEGER NOT NULL,
   theme_rating INTEGER,
   cake_rating INTEGER,
   decoration_rating INTEGER,
   review_text TEXT,
   images TEXT,
   is_approved INTEGER NOT NULL DEFAULT 0,
   is_featured INTEGER NOT NULL DEFAULT 0,
   approved_by TEXT,
   approved_at TEXT,
   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
   FOREIGN KEY (submission_id) REFERENCES cdl_submissions(id),
   FOREIGN KEY (booking_id) REFERENCES bookings(id),
   FOREIGN KEY (approved_by) REFERENCES users(id)
 );

-- CDL Gallery - Inspiration Gallery
CREATE TABLE IF NOT EXISTS cdl_gallery (
   id TEXT PRIMARY KEY,
   title TEXT NOT NULL,
   description TEXT,
   theme_id TEXT,
   images TEXT NOT NULL,
   tags TEXT,
   is_featured INTEGER NOT NULL DEFAULT 0,
   view_count INTEGER NOT NULL DEFAULT 0,
   created_by TEXT,
   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
   updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
   FOREIGN KEY (theme_id) REFERENCES cdl_themes(id),
   FOREIGN KEY (created_by) REFERENCES users(id)
 );

-- Payroll Tables
CREATE TABLE IF NOT EXISTS employee_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  designation TEXT,
  role_title TEXT,
  doj TEXT,
  ctc_annual REAL NOT NULL DEFAULT 0,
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
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS payroll_settings (
  id TEXT PRIMARY KEY,
  basic_percent REAL NOT NULL DEFAULT 40,
  hra_percent REAL NOT NULL DEFAULT 20,
  allowance_percent REAL NOT NULL DEFAULT 35,
  lta_percent REAL NOT NULL DEFAULT 5,
  pf_percent REAL NOT NULL DEFAULT 12,
  professional_tax_amount REAL NOT NULL DEFAULT 200,
  rounding_mode TEXT NOT NULL DEFAULT 'nearest',
  rounding_to INTEGER NOT NULL DEFAULT 1,
  ot_rate_per_hour REAL NOT NULL DEFAULT 100,
  ot_rate_per_half_hour REAL NOT NULL DEFAULT 60,
  ot_daily_cap REAL DEFAULT 0,
  ot_monthly_cap REAL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_by TEXT,
  updated_by TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (updated_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS commission_rules (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  threshold_type TEXT NOT NULL DEFAULT 'shows',
  threshold_value REAL NOT NULL DEFAULT 0,
  percentage REAL NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS employee_payroll_settings (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL UNIQUE,
  basic_percent REAL NOT NULL DEFAULT 40,
  hra_percent REAL NOT NULL DEFAULT 20,
  allowance_percent REAL NOT NULL DEFAULT 35,
  lta_percent REAL NOT NULL DEFAULT 5,
  pf_percent REAL NOT NULL DEFAULT 12,
  professional_tax_amount REAL NOT NULL DEFAULT 200,
  rounding_mode TEXT NOT NULL DEFAULT 'nearest',
  rounding_to INTEGER NOT NULL DEFAULT 1,
  ot_rate_per_hour REAL NOT NULL DEFAULT 100,
  ot_rate_per_half_hour REAL NOT NULL DEFAULT 60,
  ot_daily_cap REAL DEFAULT 0,
  ot_monthly_cap REAL DEFAULT 0,
  created_by TEXT,
  updated_by TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES users(id),
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (updated_by) REFERENCES users(id)
);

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
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS commissions (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  month TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  description TEXT,
  date TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'manual',
  rule_id TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES users(id),
  FOREIGN KEY (rule_id) REFERENCES commission_rules(id)
);

CREATE TABLE IF NOT EXISTS overtime_requests (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  month TEXT NOT NULL,
  hours REAL NOT NULL DEFAULT 0,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  approved_hours REAL,
  amount REAL,
  approved_by TEXT,
  approved_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES users(id),
  FOREIGN KEY (approved_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS payslips (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  month TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  gross_earnings REAL NOT NULL DEFAULT 0,
  total_deductions REAL NOT NULL DEFAULT 0,
  net_pay REAL NOT NULL DEFAULT 0,
  net_pay_words TEXT,
  rounding_adjustment REAL NOT NULL DEFAULT 0,
  file_path TEXT,
  created_by TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES users(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS payslip_items (
  id TEXT PRIMARY KEY,
  payslip_id TEXT NOT NULL,
  category TEXT NOT NULL,
  label TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  meta TEXT,
  FOREIGN KEY (payslip_id) REFERENCES payslips(id)
);

CREATE TABLE IF NOT EXISTS payslip_downloads (
  id TEXT PRIMARY KEY,
  payslip_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  downloaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (payslip_id) REFERENCES payslips(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Additional tables
CREATE TABLE IF NOT EXISTS leave_types (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  default_annual INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS leave_balances (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  leave_type_code TEXT NOT NULL,
  year INTEGER NOT NULL,
  allocated REAL NOT NULL DEFAULT 0,
  used REAL NOT NULL DEFAULT 0,
  carried_over REAL NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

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
  deleted_at TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS feedbacks (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  booking_date TEXT,
  time_slot TEXT,
  theatre_name TEXT,
  customer_name TEXT,
  phone_number TEXT,
  collected INTEGER NOT NULL DEFAULT 1,
  reason TEXT,
  created_by TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS follow_ups (
  id TEXT PRIMARY KEY,
  booking_id TEXT,
  customer_name TEXT,
  phone_number TEXT,
  reason TEXT,
  type TEXT DEFAULT 'feedback',
  status TEXT DEFAULT 'pending',
  due_at TEXT,
  completed_at TIMESTAMP,
  notified_overdue_at TIMESTAMP,
  created_by TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS refund_requests (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  requested_by TEXT NOT NULL,
  approved_by TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id),
  FOREIGN KEY (requested_by) REFERENCES users(id),
  FOREIGN KEY (approved_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  details TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS login_tracker (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  email TEXT,
  login_time TEXT NOT NULL,
  logout_time TEXT,
  session_duration_sec INTEGER,
  device_type TEXT,
  user_agent TEXT,
  ip_address TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS calendar_events (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  google_calendar_event_id TEXT,
  title TEXT NOT NULL,
  description TEXT,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  location TEXT,
  status TEXT DEFAULT 'confirmed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id)
);

CREATE TABLE IF NOT EXISTS sales_reports (
  id TEXT PRIMARY KEY,
  report_date TEXT NOT NULL,
  total_revenue REAL NOT NULL,
  food_sales REAL DEFAULT 0,
  screen_sales REAL DEFAULT 0,
  total_bookings INTEGER DEFAULT 0,
  total_guests INTEGER DEFAULT 0,
  avg_booking_value REAL DEFAULT 0,
  created_by TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS revenue_goals (
  id TEXT PRIMARY KEY,
  month TEXT NOT NULL,
  goal_amount INTEGER NOT NULL,
  created_by TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS ad_spends (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'Meta Ads',
  campaign_name TEXT NOT NULL,
  ad_set_name TEXT,
  ad_name TEXT,
  ad_spend REAL NOT NULL DEFAULT 0,
  total_leads INTEGER NOT NULL DEFAULT 0,
  good_leads INTEGER NOT NULL DEFAULT 0,
  bad_leads INTEGER NOT NULL DEFAULT 0,
  sales_count INTEGER,
  revenue REAL,
  impressions INTEGER,
  clicks INTEGER,
  created_by TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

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
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  reminder_date TEXT,
  status TEXT DEFAULT 'pending',
  created_by TEXT REFERENCES users(id),
  assigned_employees TEXT,
  booking_id TEXT REFERENCES bookings(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS infrastructure_issues (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  customer_details TEXT,
  assigned_employee TEXT REFERENCES users(id),
  expected_completion_date TEXT,
  status TEXT DEFAULT 'In-progress',
  root_cause TEXT,
  resolution_steps TEXT,
  created_by TEXT REFERENCES users(id) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS infrastructure_issue_comments (
  id TEXT PRIMARY KEY,
  issue_id TEXT REFERENCES infrastructure_issues(id) NOT NULL,
  comment TEXT NOT NULL,
  created_by TEXT REFERENCES users(id) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  assigned_users TEXT,
  status TEXT DEFAULT 'pending',
  notes TEXT,
  date TEXT NOT NULL,
  created_by TEXT REFERENCES users(id) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS google_tokens (
  id TEXT PRIMARY KEY,
  access_token TEXT,
  refresh_token TEXT,
  expiry_date INTEGER,
  token_type TEXT DEFAULT 'Bearer',
  scope TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(booking_date);
CREATE INDEX IF NOT EXISTS idx_bookings_phone ON bookings(phone_number);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);
CREATE INDEX IF NOT EXISTS idx_cdl_links_token ON cdl_links(token);
CREATE INDEX IF NOT EXISTS idx_cdl_submissions_booking ON cdl_submissions(booking_id);