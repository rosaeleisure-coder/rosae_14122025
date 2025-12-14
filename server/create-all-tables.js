import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database path
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

// Enable foreign keys
 db.pragma('foreign_keys = ON');

console.log('Creating all database tables...');

// Create tables in order of dependencies (parent tables first)
const createTablesSQL = [
  // Core tables (no dependencies)
  `CREATE TABLE IF NOT EXISTS "users" (
    "id" text PRIMARY KEY NOT NULL,
    "email" text NOT NULL,
    "firstName" text,
    "lastName" text,
    "profileImageUrl" text,
    "role" text DEFAULT 'user',
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP)
  );`,

  `CREATE TABLE IF NOT EXISTS "sessions" (
    "id" text PRIMARY KEY NOT NULL,
    "userId" text NOT NULL,
    "expiresAt" integer NOT NULL,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "configurations" (
    "key" text PRIMARY KEY NOT NULL,
    "value" text NOT NULL,
    "updatedBy" text,
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "venue_settings" (
    "id" text PRIMARY KEY NOT NULL,
    "venueName" text NOT NULL,
    "timezone" text DEFAULT 'Asia/Kolkata' NOT NULL,
    "currency" text DEFAULT 'INR' NOT NULL,
    "updatedBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  // Bookings table (depends on users)
  `CREATE TABLE IF NOT EXISTS "bookings" (
    "id" text PRIMARY KEY NOT NULL,
    "user_id" text NOT NULL,
    "title" text NOT NULL,
    "description" text,
    "start_time" text NOT NULL,
    "end_time" text NOT NULL,
    "location" text,
    "status" text DEFAULT 'confirmed',
    "created_at" text DEFAULT (CURRENT_TIMESTAMP),
    "updated_at" text DEFAULT (CURRENT_TIMESTAMP),
    "guests" integer DEFAULT 1,
    "customerName" text NOT NULL,
    "phoneNumber" text,
    "age" integer,
    "totalAmount" real DEFAULT 0,
    "cashAmount" real DEFAULT 0,
    "upiAmount" real DEFAULT 0,
    "snacksAmount" real DEFAULT 0,
    "snacksCash" real DEFAULT 0,
    "snacksUpi" real DEFAULT 0,
    "isEighteenPlus" integer DEFAULT true,
    "eighteenPlusReason" text,
    "eighteenPlusDescription" text,
    "visited" integer DEFAULT true,
    "visitedReason" text,
    "visitedDescription" text,
    "repeatCount" integer DEFAULT 0,
    "repeatParentId" text,
    "createdBy" text,
    "refundStatus" text DEFAULT 'none',
    "refundAmount" real DEFAULT 0,
    "refundReason" text,
    "refundedAt" text,
    "refundRequestedBy" text,
    "refundApprovedBy" text,
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  // CDL tables (depends on bookings, users)
  `CREATE TABLE IF NOT EXISTS "cdl_links" (
    "id" text PRIMARY KEY NOT NULL,
    "token" text NOT NULL,
    "bookingId" text NOT NULL,
    "bookingDate" text,
    "cakePoints" real DEFAULT 0 NOT NULL,
    "themePoints" real DEFAULT 0 NOT NULL,
    "decorationPoints" real DEFAULT 0 NOT NULL,
    "totalPoints" real DEFAULT 0 NOT NULL,
    "status" text DEFAULT 'active' NOT NULL,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "cdl_themes" (
    "id" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "description" text,
    "imageUrl" text,
    "price" real DEFAULT 0 NOT NULL,
    "isActive" integer DEFAULT true NOT NULL,
    "selectionCount" integer DEFAULT 0 NOT NULL,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "cdl_cakes" (
    "id" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "category" text DEFAULT 'normal' NOT NULL,
    "description" text,
    "images" text,
    "imageUrl" text,
    "price" real DEFAULT 0 NOT NULL,
    "isActive" integer DEFAULT true NOT NULL,
    "selectionCount" integer DEFAULT 0 NOT NULL,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "cdl_decorations" (
    "id" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "category" text DEFAULT 'other' NOT NULL,
    "description" text,
    "images" text,
    "imageUrl" text,
    "price" real DEFAULT 0 NOT NULL,
    "isActive" integer DEFAULT true NOT NULL,
    "selectionCount" integer DEFAULT 0 NOT NULL,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  // CDL Submissions (depends on cdl_links, bookings, cdl_themes)
  `CREATE TABLE IF NOT EXISTS "cdl_submissions" (
    "id" text PRIMARY KEY NOT NULL,
    "cdlLinkId" text NOT NULL,
    "bookingId" text NOT NULL,
    "customerName" text NOT NULL,
    "customerPhone" text NOT NULL,
    "selectedThemeId" text,
    "selectedThemePrice" real DEFAULT 0 NOT NULL,
    "themePointsUsed" real DEFAULT 0 NOT NULL,
    "selectedCakes" text,
    "cakesSubtotal" real DEFAULT 0 NOT NULL,
    "cakePointsUsed" real DEFAULT 0 NOT NULL,
    "selectedDecorations" text,
    "decorationsSubtotal" real DEFAULT 0 NOT NULL,
    "decorationPointsUsed" real DEFAULT 0 NOT NULL,
    "customRequests" text,
    "customImages" text,
    "totalPointsUsed" real DEFAULT 0 NOT NULL,
    "subtotalAmount" real DEFAULT 0 NOT NULL,
    "couponDiscount" real DEFAULT 0 NOT NULL,
    "finalAmountToPay" real DEFAULT 0 NOT NULL,
    "paymentStatus" text DEFAULT 'pending' NOT NULL,
    "paymentId" text,
    "paymentMethod" text,
    "paymentCompletedAt" text,
    "submittedAt" text DEFAULT (CURRENT_TIMESTAMP),
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("cdlLinkId") REFERENCES "cdl_links"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("selectedThemeId") REFERENCES "cdl_themes"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  // CDL Coupons and Usage
  `CREATE TABLE IF NOT EXISTS "cdl_coupons" (
    "id" text PRIMARY KEY NOT NULL,
    "code" text NOT NULL,
    "discountType" text DEFAULT 'percentage' NOT NULL,
    "discountValue" real NOT NULL,
    "minOrderAmount" real,
    "maxDiscount" real,
    "validFrom" text NOT NULL,
    "validUntil" text NOT NULL,
    "usageLimit" integer,
    "usedCount" integer DEFAULT 0 NOT NULL,
    "isActive" integer DEFAULT true NOT NULL,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "cdl_coupon_usage" (
    "id" text PRIMARY KEY NOT NULL,
    "couponId" text NOT NULL,
    "submissionId" text NOT NULL,
    "bookingId" text NOT NULL,
    "discountApplied" real NOT NULL,
    "usedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("couponId") REFERENCES "cdl_coupons"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("submissionId") REFERENCES "cdl_submissions"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE NO ACTION
  );`,

  // CDL Testimonials and Gallery
  `CREATE TABLE IF NOT EXISTS "cdl_testimonials" (
    "id" text PRIMARY KEY NOT NULL,
    "submissionId" text,
    "bookingId" text NOT NULL,
    "customerName" text NOT NULL,
    "customerPhone" text,
    "rating" integer NOT NULL,
    "themeRating" integer,
    "cakeRating" integer,
    "decorationRating" integer,
    "reviewText" text,
    "images" text,
    "isApproved" integer DEFAULT false NOT NULL,
    "isFeatured" integer DEFAULT false NOT NULL,
    "approvedBy" text,
    "approvedAt" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("submissionId") REFERENCES "cdl_submissions"("id") ON DELETE SET NULL ON UPDATE NO ACTION,
    FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("approvedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "cdl_gallery" (
    "id" text PRIMARY KEY NOT NULL,
    "title" text NOT NULL,
    "description" text,
    "themeId" text,
    "images" text NOT NULL,
    "tags" text,
    "isFeatured" integer DEFAULT false NOT NULL,
    "viewCount" integer DEFAULT 0 NOT NULL,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("themeId") REFERENCES "cdl_themes"("id") ON DELETE SET NULL ON UPDATE NO ACTION,
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  // Other business tables
  `CREATE TABLE IF NOT EXISTS "expenses" (
    "id" text PRIMARY KEY NOT NULL,
    "description" text NOT NULL,
    "amount" real NOT NULL,
    "date" text NOT NULL,
    "category" text NOT NULL,
    "paidVia" text,
    "paidCash" real,
    "paidUpi" real,
    "creatorName" text,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "ad_spends" (
    "id" text PRIMARY KEY NOT NULL,
    "date" text NOT NULL,
    "platform" text DEFAULT 'Meta Ads' NOT NULL,
    "campaignName" text NOT NULL,
    "adSetName" text,
    "adName" text,
    "adSpend" real NOT NULL,
    "totalLeads" integer NOT NULL,
    "goodLeads" integer NOT NULL,
    "badLeads" integer NOT NULL,
    "salesCount" integer,
    "revenue" real,
    "impressions" integer,
    "clicks" integer,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "leave_types" (
    "id" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "daysPerYear" integer NOT NULL,
    "requiresApproval" integer DEFAULT true NOT NULL,
    "color" text DEFAULT '#3b82f6' NOT NULL,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP)
  );`,

  `CREATE TABLE IF NOT EXISTS "leave_applications" (
    "id" text PRIMARY KEY NOT NULL,
    "userId" text NOT NULL,
    "leaveType" text NOT NULL,
    "startDate" text NOT NULL,
    "endDate" text NOT NULL,
    "partialDay" text,
    "reason" text NOT NULL,
    "status" text DEFAULT 'pending' NOT NULL,
    "reviewedBy" text,
    "reviewedAt" text,
    "keysHolderId" text,
    "keysHolderName" text,
    "coverageById" text,
    "coverageByName" text,
    "attachDocumentUrl" text,
    "compOffUsed" integer,
    "overrideOneDayRule" integer,
    "overrideReason" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("reviewedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION,
    FOREIGN KEY ("keysHolderId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION,
    FOREIGN KEY ("coverageById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "leave_balances" (
    "id" text PRIMARY KEY NOT NULL,
    "userId" text NOT NULL,
    "leaveTypeId" text NOT NULL,
    "year" integer NOT NULL,
    "totalDays" integer NOT NULL,
    "usedDays" integer DEFAULT 0 NOT NULL,
    "remainingDays" integer NOT NULL,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("leaveTypeId") REFERENCES "leave_types"("id") ON DELETE CASCADE ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "notifications" (
    "id" text PRIMARY KEY NOT NULL,
    "userId" text NOT NULL,
    "title" text NOT NULL,
    "message" text NOT NULL,
    "type" text DEFAULT 'info' NOT NULL,
    "isRead" integer DEFAULT false NOT NULL,
    "relatedId" text,
    "relatedType" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "activity_logs" (
    "id" text PRIMARY KEY NOT NULL,
    "userId" text,
    "action" text NOT NULL,
    "resourceType" text NOT NULL,
    "resourceId" text,
    "details" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "calendar_events" (
    "id" text PRIMARY KEY NOT NULL,
    "title" text NOT NULL,
    "description" text,
    "startDate" text NOT NULL,
    "endDate" text NOT NULL,
    "allDay" integer DEFAULT false NOT NULL,
    "color" text,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "sales_reports" (
    "id" text PRIMARY KEY NOT NULL,
    "date" text NOT NULL,
    "totalBookings" integer NOT NULL,
    "totalRevenue" real NOT NULL,
    "cashPayments" real NOT NULL,
    "upiPayments" real NOT NULL,
    "totalExpenses" real NOT NULL,
    "netProfit" real NOT NULL,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "daily_income" (
    "id" text PRIMARY KEY NOT NULL,
    "date" text NOT NULL,
    "numberOfShows" integer NOT NULL,
    "cashReceived" real NOT NULL,
    "upiReceived" real NOT NULL,
    "otherPayments" real NOT NULL,
    "totalRevenue" real NOT NULL,
    "adjustedShows" integer,
    "adjustedRevenue" real,
    "refundTotal" real,
    "notes" text,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "revenue_goals" (
    "id" text PRIMARY KEY NOT NULL,
    "month" text NOT NULL,
    "goalAmount" real NOT NULL,
    "currentAmount" real DEFAULT 0 NOT NULL,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "customer_tickets" (
    "id" text PRIMARY KEY NOT NULL,
    "customerName" text NOT NULL,
    "customerPhone" text NOT NULL,
    "customerEmail" text,
    "subject" text NOT NULL,
    "description" text NOT NULL,
    "status" text DEFAULT 'open' NOT NULL,
    "priority" text DEFAULT 'medium' NOT NULL,
    "assignedTo" text,
    "resolution" text,
    "resolvedAt" text,
    "deletedAt" text,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("assignedTo") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION,
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "reviews" (
    "id" text PRIMARY KEY NOT NULL,
    "bookingId" text NOT NULL,
    "customerName" text NOT NULL,
    "phoneNumber" text NOT NULL,
    "rating" integer NOT NULL,
    "review" text,
    "images" text,
    "status" text DEFAULT 'pending' NOT NULL,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "lead_infos" (
    "id" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "phone" text NOT NULL,
    "email" text,
    "eventDate" text,
    "guestCount" text,
    "budget" text,
    "venue" text,
    "notes" text,
    "status" text DEFAULT 'new' NOT NULL,
    "source" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP)
  );`,

  `CREATE TABLE IF NOT EXISTS "follow_ups" (
    "id" text PRIMARY KEY NOT NULL,
    "leadId" text NOT NULL,
    "notes" text NOT NULL,
    "status" text DEFAULT 'pending' NOT NULL,
    "dueDate" text,
    "completedAt" text,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("leadId") REFERENCES "lead_infos"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "feedbacks" (
    "id" text PRIMARY KEY NOT NULL,
    "bookingId" text,
    "customerName" text NOT NULL,
    "phoneNumber" text NOT NULL,
    "reason" text NOT NULL,
    "type" text DEFAULT 'feedback' NOT NULL,
    "status" text DEFAULT 'pending' NOT NULL,
    "dueAt" text,
    "completedAt" text,
    "notifiedOverdueAt" text,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE SET NULL ON UPDATE NO ACTION,
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "refund_requests" (
    "id" text PRIMARY KEY NOT NULL,
    "bookingId" text NOT NULL,
    "amount" real DEFAULT 0 NOT NULL,
    "reason" text NOT NULL,
    "status" text DEFAULT 'pending' NOT NULL,
    "requestedBy" text NOT NULL,
    "approvedBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("requestedBy") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("approvedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "reschedules" (
    "id" text PRIMARY KEY NOT NULL,
    "bookingId" text NOT NULL,
    "oldDate" text NOT NULL,
    "oldTimeSlot" text NOT NULL,
    "newDate" text NOT NULL,
    "newTimeSlot" text NOT NULL,
    "reason" text NOT NULL,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "google_tokens" (
    "id" text PRIMARY KEY NOT NULL,
    "access_token" text,
    "refresh_token" text,
    "expiry_date" integer,
    "token_type" text DEFAULT 'Bearer',
    "scope" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP)
  );`,

  `CREATE TABLE IF NOT EXISTS "notes" (
    "id" text PRIMARY KEY NOT NULL,
    "title" text NOT NULL,
    "description" text,
    "reminderDate" text,
    "status" text DEFAULT 'pending' NOT NULL,
    "createdBy" text NOT NULL,
    "assignedEmployees" text,
    "bookingId" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "infrastructure_issues" (
    "id" text PRIMARY KEY NOT NULL,
    "title" text NOT NULL,
    "description" text,
    "customerDetails" text,
    "assignedEmployee" text,
    "expectedCompletionDate" text,
    "status" text DEFAULT 'In-progress' NOT NULL,
    "rootCause" text,
    "resolutionSteps" text,
    "createdBy" text NOT NULL,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("assignedEmployee") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION,
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "infrastructure_issue_comments" (
    "id" text PRIMARY KEY NOT NULL,
    "issueId" text NOT NULL,
    "comment" text NOT NULL,
    "createdBy" text NOT NULL,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("issueId") REFERENCES "infrastructure_issues"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "tasks" (
    "id" text PRIMARY KEY NOT NULL,
    "title" text NOT NULL,
    "description" text,
    "assignedUsers" text,
    "status" text DEFAULT 'pending' NOT NULL,
    "notes" text,
    "date" text NOT NULL,
    "createdBy" text NOT NULL,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "login_tracker" (
    "id" text PRIMARY KEY NOT NULL,
    "userId" text NOT NULL,
    "email" text,
    "loginTime" text NOT NULL,
    "logoutTime" text,
    "sessionDurationSec" integer,
    "deviceType" text,
    "userAgent" text,
    "ipAddress" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
  );`,

  // Cash management tables (depends on users, bookings)
  `CREATE TABLE IF NOT EXISTS "cash_transactions" (
    "id" text PRIMARY KEY NOT NULL,
    "amountCents" integer NOT NULL,
    "currency" text DEFAULT 'INR' NOT NULL,
    "transactionType" text NOT NULL,
    "employeeId" text NOT NULL,
    "bookingId" text,
    "paymentSource" text,
    "note" text,
    "reconciled" integer DEFAULT false NOT NULL,
    "reconciledAt" text,
    "handinId" text,
    "metadata" text,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
    FOREIGN KEY ("employeeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE SET NULL ON UPDATE NO ACTION,
    FOREIGN KEY ("handinId") REFERENCES "cash_handins"("id") ON DELETE SET NULL ON UPDATE NO ACTION,
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "cash_handins" (
    "id" text PRIMARY KEY NOT NULL,
    "employeeId" text NOT NULL,
    "handinDate" text NOT NULL,
    "reportedTotalCents" integer NOT NULL,
    "countedTotalCents" integer NOT NULL,
    "varianceCents" integer NOT NULL,
    "currency" text DEFAULT 'INR' NOT NULL,
    "status" text DEFAULT 'pending' NOT NULL,
    "varianceReason" text,
    "processedBy" text,
    "processedAt" text,
    "createdBy" text NOT NULL,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("employeeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("processedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION,
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "cash_handin_items" (
    "id" text PRIMARY KEY NOT NULL,
    "handinId" text NOT NULL,
    "transactionId" text NOT NULL,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
    FOREIGN KEY ("handinId") REFERENCES "cash_handins"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("transactionId") REFERENCES "cash_transactions"("id") ON DELETE CASCADE ON UPDATE NO ACTION
  );`,

  // Payroll tables (depends on users)
  `CREATE TABLE IF NOT EXISTS "employee_profiles" (
    "id" text PRIMARY KEY NOT NULL,
    "userId" text NOT NULL,
    "designation" text,
    "roleTitle" text,
    "doj" text,
    "ctcAnnual" real DEFAULT 0 NOT NULL,
    "pan" text,
    "uan" text,
    "pfNumber" text,
    "bankAccountName" text,
    "bankAccountNumber" text,
    "ifsc" text,
    "bankName" text,
    "branch" text,
    "documentsJson" text,
    "active" integer DEFAULT true NOT NULL,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "payroll_settings" (
    "id" text PRIMARY KEY NOT NULL,
    "basicPercent" real DEFAULT 40 NOT NULL,
    "basicAmountMonthly" real DEFAULT 0,
    "hraPercent" real DEFAULT 20 NOT NULL,
    "allowancePercent" real DEFAULT 35 NOT NULL,
    "ltaPercent" real DEFAULT 5 NOT NULL,
    "pfPercent" real DEFAULT 12 NOT NULL,
    "professionalTaxAmount" real DEFAULT 200 NOT NULL,
    "roundingMode" text DEFAULT 'nearest' NOT NULL,
    "roundingTo" integer DEFAULT 1 NOT NULL,
    "otRatePerHour" real DEFAULT 100 NOT NULL,
    "otRatePerHalfHour" real DEFAULT 60 NOT NULL,
    "otDailyCap" real,
    "otMonthlyCap" real,
    "isActive" integer DEFAULT true NOT NULL,
    "createdBy" text,
    "updatedBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION,
    FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "employee_payroll_settings" (
    "id" text PRIMARY KEY NOT NULL,
    "employeeId" text NOT NULL,
    "basicPercent" real DEFAULT 40 NOT NULL,
    "basicAmountMonthly" real DEFAULT 0,
    "hraPercent" real DEFAULT 20 NOT NULL,
    "allowancePercent" real DEFAULT 35 NOT NULL,
    "ltaPercent" real DEFAULT 5 NOT NULL,
    "pfPercent" real DEFAULT 12 NOT NULL,
    "professionalTaxAmount" real DEFAULT 200 NOT NULL,
    "roundingMode" text DEFAULT 'nearest' NOT NULL,
    "roundingTo" integer DEFAULT 1 NOT NULL,
    "otRatePerHour" real DEFAULT 100 NOT NULL,
    "otRatePerHalfHour" real DEFAULT 60 NOT NULL,
    "otDailyCap" real,
    "otMonthlyCap" real,
    "createdBy" text,
    "updatedBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("employeeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION,
    FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "commission_rules" (
    "id" text PRIMARY KEY NOT NULL,
    "employeeId" text NOT NULL,
    "thresholdType" text DEFAULT 'shows' NOT NULL,
    "thresholdValue" real DEFAULT 0 NOT NULL,
    "percentage" real DEFAULT 0 NOT NULL,
    "isActive" integer DEFAULT true NOT NULL,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("employeeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "commissions" (
    "id" text PRIMARY KEY NOT NULL,
    "employeeId" text NOT NULL,
    "month" text NOT NULL,
    "amount" real DEFAULT 0 NOT NULL,
    "description" text,
    "date" text NOT NULL,
    "type" text DEFAULT 'manual' NOT NULL,
    "ruleId" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("employeeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("ruleId") REFERENCES "commission_rules"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "overtime_requests" (
    "id" text PRIMARY KEY NOT NULL,
    "employeeId" text NOT NULL,
    "month" text NOT NULL,
    "hours" real DEFAULT 0 NOT NULL,
    "reason" text,
    "status" text DEFAULT 'pending' NOT NULL,
    "approvedHours" real,
    "amount" real,
    "approvedBy" text,
    "approvedAt" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("employeeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("approvedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "payslips" (
    "id" text PRIMARY KEY NOT NULL,
    "employeeId" text NOT NULL,
    "month" text NOT NULL,
    "version" integer DEFAULT 1 NOT NULL,
    "grossEarnings" real DEFAULT 0 NOT NULL,
    "totalDeductions" real DEFAULT 0 NOT NULL,
    "netPay" real DEFAULT 0 NOT NULL,
    "netPayWords" text,
    "roundingAdjustment" real DEFAULT 0 NOT NULL,
    "filePath" text,
    "createdBy" text,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("employeeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "payslip_items" (
    "id" text PRIMARY KEY NOT NULL,
    "payslipId" text NOT NULL,
    "category" text NOT NULL,
    "label" text NOT NULL,
    "amount" real DEFAULT 0 NOT NULL,
    "meta" text,
    FOREIGN KEY ("payslipId") REFERENCES "payslips"("id") ON DELETE CASCADE ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "payslip_downloads" (
    "id" text PRIMARY KEY NOT NULL,
    "payslipId" text NOT NULL,
    "userId" text NOT NULL,
    "downloadedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("payslipId") REFERENCES "payslips"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
  );`,

  `CREATE TABLE IF NOT EXISTS "employee_monthly_adjustments" (
    "id" text PRIMARY KEY NOT NULL,
    "employeeId" text NOT NULL,
    "month" text NOT NULL,
    "overtimeAllowance" real DEFAULT 0 NOT NULL,
    "leavesDays" real DEFAULT 0 NOT NULL,
    "lopDays" real DEFAULT 0 NOT NULL,
    "basicAmount" real DEFAULT 0 NOT NULL,
    "commissionAmount" real DEFAULT 0 NOT NULL,
    "createdAt" text DEFAULT (CURRENT_TIMESTAMP),
    "updatedAt" text DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY ("employeeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
  );`
];

// Create indexes
const createIndexesSQL = [
  'CREATE UNIQUE INDEX IF NOT EXISTS "users_email_unique" ON "users"("email");',
  'CREATE UNIQUE INDEX IF NOT EXISTS "sessions_userId_unique" ON "sessions"("userId");',
  'CREATE INDEX IF NOT EXISTS "bookings_user_id_idx" ON "bookings"("user_id");',
  'CREATE INDEX IF NOT EXISTS "bookings_start_time_idx" ON "bookings"("start_time");',
  'CREATE UNIQUE INDEX IF NOT EXISTS "cdl_links_token_unique" ON "cdl_links"("token");',
  'CREATE UNIQUE INDEX IF NOT EXISTS "cdl_links_bookingId_unique" ON "cdl_links"("bookingId");',
  'CREATE INDEX IF NOT EXISTS "cdl_links_bookingId_idx" ON "cdl_links"("bookingId");',
  'CREATE INDEX IF NOT EXISTS "cdl_submissions_bookingId_idx" ON "cdl_submissions"("bookingId");',
  'CREATE INDEX IF NOT EXISTS "cdl_submissions_payment_status_idx" ON "cdl_submissions"("paymentStatus");',
  'CREATE UNIQUE INDEX IF NOT EXISTS "cdl_coupons_code_unique" ON "cdl_coupons"("code");',
  'CREATE INDEX IF NOT EXISTS "cdl_coupons_code_idx" ON "cdl_coupons"("code");',
  'CREATE INDEX IF NOT EXISTS "expenses_date_idx" ON "expenses"("date");',
  'CREATE INDEX IF NOT EXISTS "expenses_category_idx" ON "expenses"("category");',
  'CREATE INDEX IF NOT EXISTS "ad_spends_date_idx" ON "ad_spends"("date");',
  'CREATE INDEX IF NOT EXISTS "leave_applications_userId_idx" ON "leave_applications"("userId");',
  'CREATE INDEX IF NOT EXISTS "leave_applications_status_idx" ON "leave_applications"("status");',
  'CREATE INDEX IF NOT EXISTS "leave_balances_userId_idx" ON "leave_balances"("userId");',
  'CREATE INDEX IF NOT EXISTS "notifications_userId_idx" ON "notifications"("userId");',
  'CREATE INDEX IF NOT EXISTS "notifications_isRead_idx" ON "notifications"("isRead");',
  'CREATE INDEX IF NOT EXISTS "activity_logs_userId_idx" ON "activity_logs"("userId");',
  'CREATE INDEX IF NOT EXISTS "activity_logs_createdAt_idx" ON "activity_logs"("createdAt");',
  'CREATE INDEX IF NOT EXISTS "calendar_events_startDate_idx" ON "calendar_events"("startDate");',
  'CREATE INDEX IF NOT EXISTS "sales_reports_date_idx" ON "sales_reports"("date");',
  'CREATE INDEX IF NOT EXISTS "daily_income_date_idx" ON "daily_income"("date");',
  'CREATE INDEX IF NOT EXISTS "customer_tickets_assignedTo_idx" ON "customer_tickets"("assignedTo");',
  'CREATE INDEX IF NOT EXISTS "customer_tickets_status_idx" ON "customer_tickets"("status");',
  'CREATE INDEX IF NOT EXISTS "reviews_bookingId_idx" ON "reviews"("bookingId");',
  'CREATE INDEX IF NOT EXISTS "follow_ups_leadId_idx" ON "follow_ups"("leadId");',
  'CREATE INDEX IF NOT EXISTS "refund_requests_bookingId_idx" ON "refund_requests"("bookingId");',
  'CREATE INDEX IF NOT EXISTS "notes_bookingId_idx" ON "notes"("bookingId");',
  'CREATE INDEX IF NOT EXISTS "infrastructure_issues_assignedEmployee_idx" ON "infrastructure_issues"("assignedEmployee");',
  'CREATE INDEX IF NOT EXISTS "tasks_assignedUsers_idx" ON "tasks"("assignedUsers");',
  'CREATE INDEX IF NOT EXISTS "tasks_date_idx" ON "tasks"("date");',
  'CREATE INDEX IF NOT EXISTS "login_tracker_userId_idx" ON "login_tracker"("userId");',
  'CREATE INDEX IF NOT EXISTS "cash_transactions_employeeId_idx" ON "cash_transactions"("employeeId");',
  'CREATE INDEX IF NOT EXISTS "cash_transactions_bookingId_idx" ON "cash_transactions"("bookingId");',
  'CREATE INDEX IF NOT EXISTS "cash_transactions_createdAt_idx" ON "cash_transactions"("createdAt");',
  'CREATE INDEX IF NOT EXISTS "cash_transactions_reconciled_idx" ON "cash_transactions"("reconciled");',
  'CREATE INDEX IF NOT EXISTS "cash_handins_employeeId_idx" ON "cash_handins"("employeeId");',
  'CREATE INDEX IF NOT EXISTS "cash_handins_handinDate_idx" ON "cash_handins"("handinDate");',
  'CREATE INDEX IF NOT EXISTS "cash_handins_status_idx" ON "cash_handins"("status");',
  'CREATE INDEX IF NOT EXISTS "employee_profiles_userId_idx" ON "employee_profiles"("userId");',
  'CREATE INDEX IF NOT EXISTS "commission_rules_employeeId_idx" ON "commission_rules"("employeeId");',
  'CREATE INDEX IF NOT EXISTS "commissions_employeeId_idx" ON "commissions"("employeeId");',
  'CREATE INDEX IF NOT EXISTS "overtime_requests_employeeId_idx" ON "overtime_requests"("employeeId");',
  'CREATE INDEX IF NOT EXISTS "payslips_employeeId_idx" ON "payslips"("employeeId");',
  'CREATE INDEX IF NOT EXISTS "employee_monthly_adjustments_employeeId_idx" ON "employee_monthly_adjustments"("employeeId");'
];

// Execute table creation
try {
  console.log('Creating tables...');
  for (let i = 0; i < createTablesSQL.length; i++) {
    const sql = createTablesSQL[i];
    console.log(`Creating table ${i + 1}/${createTablesSQL.length}...`);
    db.exec(sql);
  }
  
  console.log('Creating indexes...');
  for (let i = 0; i < createIndexesSQL.length; i++) {
    const sql = createIndexesSQL[i];
    console.log(`Creating index ${i + 1}/${createIndexesSQL.length}...`);
    db.exec(sql);
  }
  
  console.log('✅ All tables and indexes created successfully!');
  
  // Show table count
  const tableCount = db.prepare("SELECT COUNT(*) as count FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").get();
  console.log(`Total tables created: ${tableCount.count}`);
  
  // List all tables
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all();
  console.log('\nTables in database:');
  tables.forEach((table, index) => {
    console.log(`${index + 1}. ${table.name}`);
  });
  
} catch (error) {
  console.error('❌ Error creating tables:', error.message);
  console.error('Full error:', error);
} finally {
  db.close();
}