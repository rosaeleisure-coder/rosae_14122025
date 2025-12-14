-- Complete PostgreSQL Table Creation Script for Rosae Theatre Management System
-- This script creates all tables with proper PostgreSQL data types and constraints
-- Includes full CDL (Custom Dynamic Link) feature schema

BEGIN;

-- Enable UUID extension for PostgreSQL
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing tables if they exist (for clean migration)
-- Uncomment the following section if you want to start fresh
/*
DROP TABLE IF EXISTS cdl_gallery CASCADE;
DROP TABLE IF EXISTS cdl_testimonials CASCADE;
DROP TABLE IF EXISTS cdl_coupon_usage CASCADE;
DROP TABLE IF EXISTS cdl_coupons CASCADE;
DROP TABLE IF EXISTS cdl_submissions CASCADE;
DROP TABLE IF EXISTS cdl_decorations CASCADE;
DROP TABLE IF EXISTS cdl_cakes CASCADE;
DROP TABLE IF EXISTS cdl_themes CASCADE;
DROP TABLE IF EXISTS cdl_links CASCADE;
DROP TABLE IF EXISTS payslip_downloads CASCADE;
DROP TABLE IF EXISTS payslip_items CASCADE;
DROP TABLE IF EXISTS payslips CASCADE;
DROP TABLE IF EXISTS overtime_requests CASCADE;
DROP TABLE IF EXISTS commissions CASCADE;
DROP TABLE IF EXISTS commission_rules CASCADE;
DROP TABLE IF EXISTS employee_payroll_settings CASCADE;
DROP TABLE IF EXISTS payroll_settings CASCADE;
DROP TABLE IF EXISTS employee_monthly_adjustments CASCADE;
DROP TABLE IF EXISTS employee_profiles CASCADE;
DROP TABLE IF EXISTS infrastructure_issue_comments CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS infrastructure_issues CASCADE;
DROP TABLE IF EXISTS notes CASCADE;
DROP TABLE IF EXISTS google_tokens CASCADE;
DROP TABLE IF EXISTS reschedules CASCADE;
DROP TABLE IF EXISTS refund_requests CASCADE;
DROP TABLE IF EXISTS login_tracker CASCADE;
DROP TABLE IF EXISTS configurations CASCADE;
DROP TABLE IF EXISTS follow_ups CASCADE;
DROP TABLE IF EXISTS feedbacks CASCADE;
DROP TABLE IF EXISTS lead_infos CASCADE;
DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS customer_tickets CASCADE;
DROP TABLE IF EXISTS daily_income CASCADE;
DROP TABLE IF EXISTS revenue_goals CASCADE;
DROP TABLE IF EXISTS sales_reports CASCADE;
DROP TABLE IF EXISTS calendar_events CASCADE;
DROP TABLE IF EXISTS activity_logs CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS leave_balances CASCADE;
DROP TABLE IF EXISTS leave_types CASCADE;
DROP TABLE IF EXISTS leave_applications CASCADE;
DROP TABLE IF EXISTS ad_spends CASCADE;
DROP TABLE IF EXISTS expenses CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS session CASCADE;
*/

-- ========================================
-- SESSION TABLE (for connect-pg-simple)
-- ========================================
CREATE TABLE IF NOT EXISTS session (
  sid VARCHAR NOT NULL COLLATE "default",
  sess JSON NOT NULL,
  expire TIMESTAMP(6) NOT NULL,
  CONSTRAINT session_pkey PRIMARY KEY (sid)
);

CREATE INDEX IF NOT EXISTS IDX_session_expire ON session (expire);

-- ========================================
-- CORE SYSTEM TABLES
-- ========================================

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  email TEXT UNIQUE NOT NULL,
  first_name TEXT,
  last_name TEXT,
  profile_image_url TEXT,
  password_hash TEXT,
  role TEXT DEFAULT 'user',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Bookings table
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  theatre_name TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  guests INTEGER NOT NULL,
  customer_name TEXT NOT NULL,
  phone_number TEXT,
  age INTEGER,
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  cash_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  upi_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  snacks_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  snacks_cash DECIMAL(10,2) NOT NULL DEFAULT 0,
  snacks_upi DECIMAL(10,2) NOT NULL DEFAULT 0,
  booking_date TEXT NOT NULL,
  is_eighteen_plus BOOLEAN NOT NULL DEFAULT TRUE,
  eighteen_plus_reason TEXT,
  eighteen_plus_description TEXT,
  visited BOOLEAN NOT NULL DEFAULT TRUE,
  visited_reason TEXT,
  visited_description TEXT,
  repeat_count INTEGER NOT NULL DEFAULT 0,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  refund_status TEXT DEFAULT 'none',
  refund_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  refund_reason TEXT,
  refunded_at TIMESTAMP WITH TIME ZONE,
  refund_requested_by TEXT,
  refund_approved_by TEXT,
  review_flag BOOLEAN NOT NULL DEFAULT FALSE,
  cdl_link_id TEXT,
  cdl_completed BOOLEAN NOT NULL DEFAULT FALSE,
  cdl_submission_id TEXT
);

-- Expenses table
CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  expense_date TEXT NOT NULL,
  paid_cash DECIMAL(10,2),
  paid_upi DECIMAL(10,2),
  paid_via TEXT,
  creator_name TEXT,
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Ad Spends table
CREATE TABLE IF NOT EXISTS ad_spends (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  date TEXT NOT NULL,
  platform TEXT NOT NULL,
  campaign_name TEXT,
  ad_set_name TEXT,
  ad_name TEXT,
  ad_spend DECIMAL(10,2) NOT NULL,
  total_leads INTEGER,
  good_leads INTEGER,
  bad_leads INTEGER,
  sales_count INTEGER,
  revenue DECIMAL(10,2),
  impressions INTEGER,
  clicks INTEGER,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Leave Applications table
CREATE TABLE IF NOT EXISTS leave_applications (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  user_id TEXT NOT NULL REFERENCES users(id),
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
  comp_off_used BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT DEFAULT 'pending',
  override_one_day_rule BOOLEAN NOT NULL DEFAULT FALSE,
  override_reason TEXT,
  reviewed_by TEXT REFERENCES users(id),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Leave Types table
CREATE TABLE IF NOT EXISTS leave_types (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  default_annual INTEGER,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

-- Leave Balances table
CREATE TABLE IF NOT EXISTS leave_balances (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  user_id TEXT NOT NULL REFERENCES users(id),
  leave_type_code TEXT NOT NULL,
  year INTEGER NOT NULL,
  allocated DECIMAL(5,2) NOT NULL DEFAULT 0,
  used DECIMAL(5,2) NOT NULL DEFAULT 0,
  carried_over DECIMAL(5,2) NOT NULL DEFAULT 0
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  user_id TEXT NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  type TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  related_type TEXT,
  related_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Activity Logs table
CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  user_id TEXT REFERENCES users(id),
  action TEXT NOT NULL,
  resource_type TEXT,
  resource_id TEXT,
  details TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Calendar Events table
CREATE TABLE IF NOT EXISTS calendar_events (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  booking_id TEXT REFERENCES bookings(id),
  title TEXT NOT NULL,
  description TEXT,
  start_time TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE NOT NULL,
  location TEXT,
  status TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Sales Reports table
CREATE TABLE IF NOT EXISTS sales_reports (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  report_date TEXT NOT NULL,
  total_revenue DECIMAL(10,2) NOT NULL DEFAULT 0,
  food_sales DECIMAL(10,2) NOT NULL DEFAULT 0,
  screen_sales DECIMAL(10,2) NOT NULL DEFAULT 0,
  total_bookings INTEGER NOT NULL DEFAULT 0,
  total_guests INTEGER NOT NULL DEFAULT 0,
  avg_booking_value DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Revenue Goals table
CREATE TABLE IF NOT EXISTS revenue_goals (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  month TEXT NOT NULL,
  goal_amount DECIMAL(10,2) NOT NULL,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Daily Income table
CREATE TABLE IF NOT EXISTS daily_income (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  date TEXT NOT NULL,
  number_of_shows INTEGER NOT NULL DEFAULT 0,
  cash_received DECIMAL(10,2) NOT NULL DEFAULT 0,
  upi_received DECIMAL(10,2) NOT NULL DEFAULT 0,
  other_payments DECIMAL(10,2) NOT NULL DEFAULT 0,
  notes TEXT,
  adjusted_shows INTEGER,
  adjusted_revenue DECIMAL(10,2),
  refund_total DECIMAL(10,2),
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Customer Tickets table
CREATE TABLE IF NOT EXISTS customer_tickets (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  booking_id TEXT REFERENCES bookings(id),
  reason TEXT NOT NULL,
  notes TEXT,
  time_slot TEXT,
  status TEXT,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP WITH TIME ZONE
);

-- Reviews table
CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  booking_id TEXT REFERENCES bookings(id),
  phone TEXT,
  name TEXT,
  token TEXT,
  status TEXT,
  requested_at TIMESTAMP WITH TIME ZONE,
  submitted_at TIMESTAMP WITH TIME ZONE,
  verified_at TIMESTAMP WITH TIME ZONE,
  verification_method TEXT,
  gmaps_place_id TEXT,
  gmaps_review_id TEXT,
  note TEXT
);

-- Lead Infos table
CREATE TABLE IF NOT EXISTS lead_infos (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  date TEXT NOT NULL,
  shift TEXT NOT NULL,
  source TEXT NOT NULL,
  total_leads INTEGER NOT NULL DEFAULT 0,
  good_leads INTEGER NOT NULL DEFAULT 0,
  bad_leads INTEGER NOT NULL DEFAULT 0,
  calls_made INTEGER NOT NULL DEFAULT 0,
  description TEXT,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Feedbacks table
CREATE TABLE IF NOT EXISTS feedbacks (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  booking_id TEXT REFERENCES bookings(id),
  booking_date TEXT,
  time_slot TEXT,
  theatre_name TEXT,
  customer_name TEXT,
  phone_number TEXT,
  collected BOOLEAN NOT NULL DEFAULT FALSE,
  reason TEXT,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Follow Ups table
CREATE TABLE IF NOT EXISTS follow_ups (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  booking_id TEXT REFERENCES bookings(id),
  customer_name TEXT,
  phone_number TEXT,
  reason TEXT,
  type TEXT,
  status TEXT,
  due_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  notified_overdue_at TIMESTAMP WITH TIME ZONE,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Configurations table
CREATE TABLE IF NOT EXISTS configurations (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_by TEXT REFERENCES users(id),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Login Tracker table
CREATE TABLE IF NOT EXISTS login_tracker (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  user_id TEXT REFERENCES users(id),
  email TEXT,
  login_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  logout_time TIMESTAMP WITH TIME ZONE,
  session_duration_sec INTEGER,
  device_type TEXT,
  user_agent TEXT,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Refund Requests table
CREATE TABLE IF NOT EXISTS refund_requests (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  booking_id TEXT REFERENCES bookings(id),
  amount DECIMAL(10,2) NOT NULL,
  reason TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  requested_by TEXT REFERENCES users(id),
  approved_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Reschedules table
CREATE TABLE IF NOT EXISTS reschedules (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  booking_id TEXT REFERENCES bookings(id),
  old_date TEXT,
  old_time_slot TEXT,
  new_date TEXT,
  new_time_slot TEXT,
  reason TEXT,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Google Tokens table
CREATE TABLE IF NOT EXISTS google_tokens (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  expiry_date BIGINT,
  token_type TEXT DEFAULT 'Bearer',
  scope TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Notes table
CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  title TEXT NOT NULL,
  description TEXT,
  reminder_date TIMESTAMP WITH TIME ZONE,
  status TEXT DEFAULT 'pending',
  created_by TEXT REFERENCES users(id),
  assigned_employees TEXT, -- JSON array
  booking_id TEXT REFERENCES bookings(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Infrastructure Issues table
CREATE TABLE IF NOT EXISTS infrastructure_issues (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  customer_details TEXT,
  assigned_employee TEXT,
  expected_completion_date TIMESTAMP WITH TIME ZONE,
  status TEXT DEFAULT 'open',
  root_cause TEXT,
  resolution_steps TEXT,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  title TEXT NOT NULL,
  description TEXT,
  assigned_users TEXT, -- JSON array
  status TEXT DEFAULT 'pending',
  notes TEXT,
  date TEXT,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Infrastructure Issue Comments table
CREATE TABLE IF NOT EXISTS infrastructure_issue_comments (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  issue_id TEXT NOT NULL REFERENCES infrastructure_issues(id),
  comment TEXT NOT NULL,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Employee Profiles table
CREATE TABLE IF NOT EXISTS employee_profiles (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  user_id TEXT REFERENCES users(id),
  designation TEXT,
  role_title TEXT,
  doj DATE,
  ctc_annual DECIMAL(12,2),
  pan TEXT,
  uan TEXT,
  pf_number TEXT,
  bank_account_name TEXT,
  bank_account_number TEXT,
  ifsc TEXT,
  bank_name TEXT,
  branch TEXT,
  documents_json TEXT, -- JSON
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Payroll Settings table
CREATE TABLE IF NOT EXISTS payroll_settings (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  basic_percent DECIMAL(5,2),
  basic_amount_monthly DECIMAL(10,2),
  hra_percent DECIMAL(5,2),
  allowance_percent DECIMAL(5,2),
  lta_percent DECIMAL(5,2),
  pf_percent DECIMAL(5,2),
  professional_tax_amount DECIMAL(8,2),
  rounding_mode TEXT,
  rounding_to DECIMAL(8,2),
  ot_rate_per_hour DECIMAL(8,2),
  ot_rate_per_half_hour DECIMAL(8,2),
  ot_daily_cap DECIMAL(8,2),
  ot_monthly_cap DECIMAL(8,2),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by TEXT REFERENCES users(id),
  updated_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Employee Payroll Settings table
CREATE TABLE IF NOT EXISTS employee_payroll_settings (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  employee_id TEXT NOT NULL,
  basic_percent DECIMAL(5,2),
  basic_amount_monthly DECIMAL(10,2),
  hra_percent DECIMAL(5,2),
  allowance_percent DECIMAL(5,2),
  lta_percent DECIMAL(5,2),
  pf_percent DECIMAL(5,2),
  professional_tax_amount DECIMAL(8,2),
  rounding_mode TEXT,
  rounding_to DECIMAL(8,2),
  ot_rate_per_hour DECIMAL(8,2),
  ot_rate_per_half_hour DECIMAL(8,2),
  ot_daily_cap DECIMAL(8,2),
  ot_monthly_cap DECIMAL(8,2),
  created_by TEXT REFERENCES users(id),
  updated_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Commission Rules table
CREATE TABLE IF NOT EXISTS commission_rules (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  employee_id TEXT NOT NULL,
  threshold_type TEXT NOT NULL,
  threshold_value DECIMAL(10,2) NOT NULL,
  percentage DECIMAL(5,2) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Commissions table
CREATE TABLE IF NOT EXISTS commissions (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  employee_id TEXT NOT NULL,
  month TEXT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  description TEXT,
  date TEXT,
  type TEXT,
  rule_id TEXT REFERENCES commission_rules(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Overtime Requests table
CREATE TABLE IF NOT EXISTS overtime_requests (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  employee_id TEXT NOT NULL,
  month TEXT NOT NULL,
  hours DECIMAL(5,2) NOT NULL,
  reason TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  approved_hours DECIMAL(5,2),
  amount DECIMAL(10,2),
  approved_by TEXT REFERENCES users(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Payslips table
CREATE TABLE IF NOT EXISTS payslips (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  employee_id TEXT NOT NULL,
  month TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  gross_earnings DECIMAL(12,2) NOT NULL,
  total_deductions DECIMAL(12,2) NOT NULL,
  net_pay DECIMAL(12,2) NOT NULL,
  net_pay_words TEXT,
  rounding_adjustment DECIMAL(8,2),
  file_path TEXT,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Payslip Items table
CREATE TABLE IF NOT EXISTS payslip_items (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  payslip_id TEXT NOT NULL REFERENCES payslips(id),
  category TEXT NOT NULL,
  label TEXT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  meta TEXT -- JSON
);

-- Payslip Downloads table
CREATE TABLE IF NOT EXISTS payslip_downloads (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  payslip_id TEXT NOT NULL REFERENCES payslips(id),
  user_id TEXT REFERENCES users(id),
  downloaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Employee Monthly Adjustments table
CREATE TABLE IF NOT EXISTS employee_monthly_adjustments (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  employee_id TEXT NOT NULL,
  month TEXT NOT NULL,
  overtime_allowance DECIMAL(10,2) NOT NULL DEFAULT 0,
  leaves_days DECIMAL(5,2) NOT NULL DEFAULT 0,
  lop_days DECIMAL(5,2) NOT NULL DEFAULT 0,
  basic_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  commission_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- CDL (Custom Dynamic Link) FEATURE TABLES
-- ========================================

-- CDL Links - One unique link per booking
CREATE TABLE IF NOT EXISTS cdl_links (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  token TEXT NOT NULL UNIQUE, -- 32-char random string for URL
  booking_id TEXT NOT NULL UNIQUE REFERENCES bookings(id), -- One link per booking

  -- Points allocation (complementary credits in rupees)
  cake_points DECIMAL(8,2) NOT NULL DEFAULT 0,
  theme_points DECIMAL(8,2) NOT NULL DEFAULT 0,
  decoration_points DECIMAL(8,2) NOT NULL DEFAULT 0,
  total_points DECIMAL(8,2) NOT NULL DEFAULT 0, -- Sum of all points

  status TEXT NOT NULL DEFAULT 'active', -- active | completed | cancelled

  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- CDL Themes - Master data
CREATE TABLE IF NOT EXISTS cdl_themes (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  name TEXT NOT NULL,
  description TEXT,
  image_url TEXT, -- Single image
  price DECIMAL(8,2) NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,

  -- Analytics
  selection_count INTEGER NOT NULL DEFAULT 0, -- Track popularity

  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- CDL Cakes - Master data
CREATE TABLE IF NOT EXISTS cdl_cakes (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'normal', -- normal | premium
  description TEXT,
  images TEXT, -- JSON array ["url1", "url2", "url3"] - Legacy field
  image_url TEXT, -- Single image URL
  price DECIMAL(8,2) NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,

  -- Analytics
  selection_count INTEGER NOT NULL DEFAULT 0,

  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- CDL Decorations - Master data
CREATE TABLE IF NOT EXISTS cdl_decorations (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'other', -- balloons | lights | flowers | props | other
  description TEXT,
  images TEXT, -- JSON array ["url1", "url2"] - Legacy field
  image_url TEXT, -- Single image URL
  price DECIMAL(8,2) NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,

  -- Analytics
  selection_count INTEGER NOT NULL DEFAULT 0,

  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- CDL Submissions - Customer selections
CREATE TABLE IF NOT EXISTS cdl_submissions (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  cdl_link_id TEXT NOT NULL REFERENCES cdl_links(id),
  booking_id TEXT NOT NULL REFERENCES bookings(id),

  -- Customer info
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,

  -- Theme selection
  selected_theme_id TEXT REFERENCES cdl_themes(id),
  selected_theme_price DECIMAL(8,2) NOT NULL DEFAULT 0,
  theme_points_used DECIMAL(8,2) NOT NULL DEFAULT 0,

  -- Cakes selection (JSON array)
  selected_cakes TEXT, -- [{cdl_cake_id, name, price, qty, images}]
  cakes_subtotal DECIMAL(8,2) NOT NULL DEFAULT 0,
  cake_points_used DECIMAL(8,2) NOT NULL DEFAULT 0,

  -- Decorations selection (JSON array)
  selected_decorations TEXT, -- [{cdl_decoration_id, name, price, qty}]
  decorations_subtotal DECIMAL(8,2) NOT NULL DEFAULT 0,
  decoration_points_used DECIMAL(8,2) NOT NULL DEFAULT 0,

  -- Custom requests
  custom_requests TEXT,
  custom_images TEXT, -- JSON array ["url1", "url2"]

  -- Financial breakdown
  total_points_used DECIMAL(8,2) NOT NULL DEFAULT 0,
  subtotal_amount DECIMAL(8,2) NOT NULL DEFAULT 0, -- Before points & coupon
  coupon_discount DECIMAL(8,2) NOT NULL DEFAULT 0,
  final_amount_to_pay DECIMAL(8,2) NOT NULL DEFAULT 0, -- After points & coupon

  -- Payment tracking
  payment_status TEXT NOT NULL DEFAULT 'pending', -- pending | completed | failed | free
  payment_id TEXT, -- From gateway or UPI transaction ID
  payment_method TEXT, -- online | cash | upi | gpay | phonepe | paytm
  payment_completed_at TIMESTAMP WITH TIME ZONE,

  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- CDL Coupons - Discount codes
CREATE TABLE IF NOT EXISTS cdl_coupons (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  code TEXT NOT NULL UNIQUE, -- SUMMER20, BIRTHDAY50
  discount_type TEXT NOT NULL DEFAULT 'percentage', -- percentage | fixed
  discount_value DECIMAL(8,2) NOT NULL, -- 20 (for 20%) or 500 (for ₹500 off)
  min_order_amount DECIMAL(8,2), -- Minimum order value to apply
  max_discount DECIMAL(8,2), -- Max discount cap for percentage type
  valid_from TIMESTAMP WITH TIME ZONE NOT NULL,
  valid_until TIMESTAMP WITH TIME ZONE NOT NULL,
  usage_limit INTEGER, -- null = unlimited
  used_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,

  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- CDL Coupon Usage Tracking
CREATE TABLE IF NOT EXISTS cdl_coupon_usage (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  coupon_id TEXT NOT NULL REFERENCES cdl_coupons(id),
  submission_id TEXT NOT NULL REFERENCES cdl_submissions(id),
  booking_id TEXT NOT NULL REFERENCES bookings(id),
  discount_applied DECIMAL(8,2) NOT NULL,
  used_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- CDL Testimonials - Customer Reviews
CREATE TABLE IF NOT EXISTS cdl_testimonials (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  submission_id TEXT REFERENCES cdl_submissions(id),
  booking_id TEXT NOT NULL REFERENCES bookings(id),

  -- Customer info
  customer_name TEXT NOT NULL,
  customer_phone TEXT,

  -- Ratings
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5), -- Overall 1-5
  theme_rating INTEGER CHECK (theme_rating >= 1 AND theme_rating <= 5),
  cake_rating INTEGER CHECK (cake_rating >= 1 AND cake_rating <= 5),
  decoration_rating INTEGER CHECK (decoration_rating >= 1 AND decoration_rating <= 5),

  review_text TEXT,
  images TEXT, -- JSON array of customer photos

  -- Moderation
  is_approved BOOLEAN NOT NULL DEFAULT FALSE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,

  approved_by TEXT REFERENCES users(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- CDL Gallery - Inspiration Gallery
CREATE TABLE IF NOT EXISTS cdl_gallery (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  title TEXT NOT NULL,
  description TEXT,
  theme_id TEXT REFERENCES cdl_themes(id),
  images TEXT NOT NULL, -- JSON array ["url1", "url2", "url3"]
  tags TEXT, -- JSON array ["romantic", "birthday", "luxury"]

  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  view_count INTEGER NOT NULL DEFAULT 0,

  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- CREATE INDEXES FOR PERFORMANCE
-- ========================================

-- Core indexes
CREATE INDEX IF NOT EXISTS idx_bookings_booking_date ON bookings(booking_date);
CREATE INDEX IF NOT EXISTS idx_bookings_customer_name ON bookings(customer_name);
CREATE INDEX IF NOT EXISTS idx_bookings_phone_number ON bookings(phone_number);
CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings(created_at);
CREATE INDEX IF NOT EXISTS idx_bookings_cdl_link_id ON bookings(cdl_link_id);
CREATE INDEX IF NOT EXISTS idx_expenses_expense_date ON expenses(expense_date);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);
CREATE INDEX IF NOT EXISTS idx_daily_income_date ON daily_income(date);
CREATE INDEX IF NOT EXISTS idx_leave_applications_user_id ON leave_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_leave_applications_status ON leave_applications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_resource_type ON activity_logs(resource_type);
CREATE INDEX IF NOT EXISTS idx_reviews_booking_id ON reviews(booking_id);
CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(status);
CREATE INDEX IF NOT EXISTS idx_follow_ups_status ON follow_ups(status);
CREATE INDEX IF NOT EXISTS idx_follow_ups_due_at ON follow_ups(due_at);
CREATE INDEX IF NOT EXISTS idx_employee_profiles_user_id ON employee_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_payslips_employee_id ON payslips(employee_id);
CREATE INDEX IF NOT EXISTS idx_payslips_month ON payslips(month);

-- CDL specific indexes
CREATE INDEX IF NOT EXISTS idx_cdl_links_token ON cdl_links(token);
CREATE INDEX IF NOT EXISTS idx_cdl_links_booking_id ON cdl_links(booking_id);
CREATE INDEX IF NOT EXISTS idx_cdl_submissions_booking_id ON cdl_submissions(booking_id);
CREATE INDEX IF NOT EXISTS idx_cdl_submissions_cdl_link_id ON cdl_submissions(cdl_link_id);
CREATE INDEX IF NOT EXISTS idx_cdl_submissions_payment_status ON cdl_submissions(payment_status);
CREATE INDEX IF NOT EXISTS idx_cdl_coupons_code ON cdl_coupons(code);
CREATE INDEX IF NOT EXISTS idx_cdl_themes_is_active ON cdl_themes(is_active);
CREATE INDEX IF NOT EXISTS idx_cdl_cakes_is_active ON cdl_cakes(is_active);
CREATE INDEX IF NOT EXISTS idx_cdl_decorations_is_active ON cdl_decorations(is_active);

-- ========================================
-- INSERT DEFAULT DATA
-- ========================================

-- Insert default admin user
INSERT INTO users (id, email, first_name, last_name, role, active)
VALUES ('admin-001', 'admin@rosae.com', 'Admin', 'User', 'admin', true)
ON CONFLICT (email) DO NOTHING;

-- Insert default leave types
INSERT INTO leave_types (id, code, name, default_annual, active) VALUES
  ('leave-001', 'PTO', 'Paid Time Off', 24, true),
  ('leave-002', 'SICK', 'Sick Leave', 12, true),
  ('leave-003', 'PERSONAL', 'Personal Leave', 5, true),
  ('leave-004', 'COMP', 'Compensatory Off', 0, true)
ON CONFLICT (code) DO NOTHING;

-- Insert default configurations
INSERT INTO configurations (key, value, updated_by) VALUES
  ('company_name', 'Rosae Theatre', 'admin-001'),
  ('theatre_capacity', '50', 'admin-001'),
  ('booking_advance_days', '30', 'admin-001'),
  ('min_age_restriction', '18', 'admin-001')
ON CONFLICT (key) DO NOTHING;

-- Insert sample CDL themes
INSERT INTO cdl_themes (id, name, description, price, is_active, created_by) VALUES
  ('theme-001', 'Romantic Evening', 'Perfect for couples with soft lighting and rose petals', 500.00, true, 'admin-001'),
  ('theme-002', 'Birthday Celebration', 'Colorful birthday theme with balloons and streamers', 400.00, true, 'admin-001'),
  ('theme-003', 'Anniversary Special', 'Elegant anniversary setup with golden decorations', 600.00, true, 'admin-001'),
  ('theme-004', 'Kids Party', 'Fun and playful theme for children celebrations', 350.00, true, 'admin-001'),
  ('theme-005', 'Corporate Event', 'Professional setup for business celebrations', 450.00, true, 'admin-001')
ON CONFLICT (id) DO NOTHING;

-- Insert sample CDL cakes
INSERT INTO cdl_cakes (id, name, category, description, price, is_active, created_by) VALUES
  ('cake-001', 'Chocolate Truffle Cake', 'premium', 'Rich chocolate cake with truffle coating', 800.00, true, 'admin-001'),
  ('cake-002', 'Vanilla Sponge Cake', 'normal', 'Classic vanilla sponge with cream frosting', 400.00, true, 'admin-001'),
  ('cake-003', 'Red Velvet Cake', 'premium', 'Moist red velvet with cream cheese frosting', 700.00, true, 'admin-001'),
  ('cake-004', 'Black Forest Cake', 'premium', 'Traditional black forest with cherries', 750.00, true, 'admin-001'),
  ('cake-005', 'Strawberry Cake', 'normal', 'Fresh strawberry cake with whipped cream', 500.00, true, 'admin-001'),
  ('cake-006', 'Butterscotch Cake', 'normal', 'Butterscotch flavored sponge cake', 450.00, true, 'admin-001')
ON CONFLICT (id) DO NOTHING;

-- Insert sample CDL decorations
INSERT INTO cdl_decorations (id, name, category, description, price, is_active, created_by) VALUES
  ('deco-001', 'Rose Petals Decoration', 'flowers', 'Fresh rose petals scattered around', 200.00, true, 'admin-001'),
  ('deco-002', 'LED String Lights', 'lights', 'Warm white LED string lights', 150.00, true, 'admin-001'),
  ('deco-003', 'Balloon Arch', 'balloons', 'Colorful balloon arch at entrance', 300.00, true, 'admin-001'),
  ('deco-004', 'Candle Setup', 'lights', 'Romantic candle arrangement', 180.00, true, 'admin-001'),
  ('deco-005', 'Photo Props', 'props', 'Fun photo booth props and frames', 120.00, true, 'admin-001'),
  ('deco-006', 'Table Runner', 'other', 'Elegant table runner and placemats', 100.00, true, 'admin-001'),
  ('deco-007', 'Flower Bouquet', 'flowers', 'Fresh flower bouquet centerpiece', 250.00, true, 'admin-001')
ON CONFLICT (id) DO NOTHING;

-- Insert sample coupon
INSERT INTO cdl_coupons (id, code, discount_type, discount_value, min_order_amount, valid_from, valid_until, is_active, created_by) VALUES
  ('coupon-001', 'WELCOME50', 'fixed', 50.00, 500.00, '2024-01-01 00:00:00+00:00', '2024-12-31 23:59:59+00:00', true, 'admin-001')
ON CONFLICT (code) DO NOTHING;

COMMIT;
