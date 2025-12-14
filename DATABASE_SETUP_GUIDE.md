# PostgreSQL Database Setup Guide for Rosae Theatre Management System

This guide will help you set up and migrate all tables to PostgreSQL, including the complete CDL (Custom Dynamic Link) feature schema.

## 🚀 Quick Start

### 1. Prerequisites

- PostgreSQL server running (version 12+ recommended)
- Node.js and npm installed
- Database created (e.g., `rosae_db`)

### 2. Environment Setup

Create or update your `.env` file:

```bash
DATABASE_URL=postgresql://username:password@host:port/database_name
NODE_ENV=production
```

Example:
```bash
DATABASE_URL=postgresql://postgres:admin@localhost:5432/rosae_db
NODE_ENV=production
```

### 3. Run Migration

Execute the complete migration with one command:

```bash
npm run db:setup
```

### 4. Verify Setup

Check if everything was created correctly:

```bash
npm run db:verify
```

## 📋 Detailed Steps

### Step 1: Database Connection

First, verify your PostgreSQL connection:

```bash
npm run db:check
```

This will:
- Test database connectivity
- Show current environment configuration
- List existing tables
- Check for CDL data

### Step 2: Create All Tables

Run the comprehensive migration script:

```bash
npm run db:setup
```

This creates **43 tables** including:

#### Core System Tables (5)
- `session` - Session management
- `users` - User accounts and authentication
- `bookings` - Theatre bookings
- `expenses` - Business expenses
- `configurations` - System settings

#### CDL Feature Tables (8)
- `cdl_links` - Unique CDL links per booking
- `cdl_themes` - Available themes
- `cdl_cakes` - Cake options
- `cdl_decorations` - Decoration options
- `cdl_submissions` - Customer selections
- `cdl_coupons` - Discount codes
- `cdl_coupon_usage` - Coupon usage tracking
- `cdl_testimonials` - Customer reviews
- `cdl_gallery` - Inspiration gallery

#### HR & Payroll Tables (14)
- `employee_profiles` - Employee information
- `payroll_settings` - Payroll configuration
- `employee_payroll_settings` - Individual payroll settings
- `commission_rules` - Commission rules
- `commissions` - Commission records
- `overtime_requests` - Overtime tracking
- `payslips` - Generated payslips
- `payslip_items` - Payslip line items
- `payslip_downloads` - Download tracking
- `employee_monthly_adjustments` - Monthly adjustments
- `leave_types` - Leave categories
- `leave_applications` - Leave requests
- `leave_balances` - Leave balance tracking

#### Analytics & Reporting Tables (4)
- `ad_spends` - Marketing spend tracking
- `sales_reports` - Sales analytics
- `daily_income` - Daily revenue
- `revenue_goals` - Revenue targets

#### Customer Management Tables (4)
- `reviews` - Customer reviews
- `feedbacks` - Feedback collection
- `follow_ups` - Follow-up tasks
- `customer_tickets` - Support tickets

#### Operations Tables (6)
- `notes` - Internal notes
- `tasks` - Task management
- `infrastructure_issues` - Infrastructure tracking
- `infrastructure_issue_comments` - Issue comments
- `reschedules` - Booking reschedules
- `refund_requests` - Refund processing

#### System Tables (4)
- `activity_logs` - Activity tracking
- `notifications` - System notifications
- `login_tracker` - Login analytics
- `google_tokens` - Google integration tokens

### Step 3: Populate CDL Data

Add sample CDL data for testing:

```bash
npm run cdl:populate
```

This creates:
- 5 sample themes (Romantic, Birthday, Anniversary, etc.)
- 6 sample cakes (Chocolate Truffle, Red Velvet, etc.)
- 7 sample decorations (Rose Petals, LED Lights, etc.)
- 1 sample coupon (WELCOME50)
- Test booking and CDL link

### Step 4: Test CDL Workflow

Test the complete CDL workflow:

```bash
npm run cdl:test
```

This will:
- Create test submissions
- Verify data integrity
- Test all CDL relationships

### Step 5: Verify Complete Setup

Run the comprehensive verification:

```bash
npm run db:verify
```

Expected output:
- ✅ All 43+ tables created
- ✅ Proper indexes created
- ✅ Foreign key relationships established
- ✅ Sample data populated
- ✅ CDL workflow ready

## 🔧 Manual Migration (Alternative)

If you prefer to run the SQL manually:

1. **Connect to your PostgreSQL database:**
   ```bash
   psql -h localhost -U postgres -d rosae_db
   ```

2. **Run the migration file:**
   ```sql
   \i create-all-postgresql-tables.sql
   ```

3. **Verify tables were created:**
   ```sql
   \dt
   ```

## 🎯 CDL Schema Details

### CDL Links Table
```sql
CREATE TABLE cdl_links (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  token TEXT NOT NULL UNIQUE,
  booking_id TEXT NOT NULL UNIQUE REFERENCES bookings(id),
  cake_points DECIMAL(8,2) NOT NULL DEFAULT 0,
  theme_points DECIMAL(8,2) NOT NULL DEFAULT 0,
  decoration_points DECIMAL(8,2) NOT NULL DEFAULT 0,
  total_points DECIMAL(8,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

### CDL Submissions Table
```sql
CREATE TABLE cdl_submissions (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::TEXT,
  cdl_link_id TEXT NOT NULL REFERENCES cdl_links(id),
  booking_id TEXT NOT NULL REFERENCES bookings(id),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  selected_theme_id TEXT REFERENCES cdl_themes(id),
  selected_cakes TEXT, -- JSON array
  selected_decorations TEXT, -- JSON array
  final_amount_to_pay DECIMAL(8,2) NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'pending',
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

## 🔍 Troubleshooting

### Common Issues

#### 1. Connection Failed
```bash
❌ PostgreSQL connection failed!
Error: ECONNREFUSED
```

**Solution:**
- Check if PostgreSQL service is running
- Verify DATABASE_URL is correct
- Ensure database exists

#### 2. Permission Denied
```bash
❌ permission denied for schema public
```

**Solution:**
```sql
GRANT ALL PRIVILEGES ON SCHEMA public TO your_username;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO your_username;
```

#### 3. Extension Not Found
```bash
❌ extension "uuid-ossp" does not exist
```

**Solution:**
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

#### 4. Tables Already Exist
```bash
ERROR: relation "users" already exists
```

**Solution:**
- This is normal if you've run migration before
- To start fresh, uncomment DROP statements in the SQL file

### Verification Commands

Check specific components:

```bash
# Check database connection
npm run db:check

# Verify table structure
npm run db:verify

# Check CDL data specifically
node debug-cdl-submissions.js

# Test CDL workflow end-to-end
node test-postgresql-cdl-system.js
```

## 📊 Database Schema Diagram

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   bookings  │───→│  cdl_links  │───→│cdl_submissions│
└─────────────┘    └─────────────┘    └─────────────┘
                                            │
                                            ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ cdl_themes  │    │  cdl_cakes  │    │cdl_decorations│
└─────────────┘    └─────────────┘    └─────────────┘
```

## 🎯 Production Deployment

For production deployment:

1. **Set environment variables:**
   ```bash
   DATABASE_URL=postgresql://user:pass@prod-host:5432/rosae_prod
   NODE_ENV=production
   ```

2. **Run migration:**
   ```bash
   npm run db:setup
   ```

3. **Verify deployment:**
   ```bash
   npm run db:verify
   ```

4. **Start application:**
   ```bash
   npm run start
   ```

## 📞 Support

If you encounter issues:

1. Check the logs for detailed error messages
2. Verify your PostgreSQL version (12+ required)
3. Ensure your user has sufficient database privileges
4. Check if all required extensions are installed

For CDL-specific issues:
- Verify foreign key relationships are working
- Check that sample data was inserted correctly
- Test the public CDL submission flow

## ✅ Success Checklist

After running the migration, verify:

- [ ] 43+ tables created successfully
- [ ] All CDL tables present (cdl_links, cdl_themes, etc.)
- [ ] Sample data populated (themes, cakes, decorations)
- [ ] Indexes created for performance
- [ ] Foreign key relationships working
- [ ] CDL submission workflow functional
- [ ] Admin dashboard shows CDL data
- [ ] Public CDL form accessible

Your PostgreSQL database is now ready for the complete Rosae Theatre Management System with full CDL feature support!