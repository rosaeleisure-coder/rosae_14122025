-- Simple PostgreSQL migration for essential tables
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
  created_by TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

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
  total_points_used INTEGER DEFAULT 0,
  subtotal_amount REAL DEFAULT 0,
  coupon_discount REAL DEFAULT 0,
  final_amount_to_pay REAL DEFAULT 0,
  payment_status TEXT DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO users (id, email, first_name, last_name, role, active)
VALUES ('admin-001', 'admin@rosae.com', 'Admin', 'User', 'admin', 1)
ON CONFLICT (email) DO NOTHING;