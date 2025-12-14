

import { sql, relations } from "drizzle-orm";
import {
    mysqlTable,
    text,
    int,
    double,
    boolean,
    timestamp,
    varchar,
    serial,
    bigint,
} from "drizzle-orm/mysql-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Helper for random IDs (Postgres doesn't have randomblob/hex built-in exactly like SQLite, 
// but we can use gen_random_uuid() if pgcrypto is enabled, or just default to UUIDs.
// For compatibility with existing text IDs, we'll keep them as text but might use a different default or application-side generation.
// Since the app generates IDs or relies on defaults, we'll use a simple default for now or rely on application logic.
// Actually, the SQLite schema uses a complex random hex string. We can replicate this or use UUIDs.
// Let's stick to text IDs for compatibility.

// Sessions
export const sessions = mysqlTable("sessions", {
    sid: varchar("sid", { length: 255 }).primaryKey(),
    sess: text("sess").notNull(),
    expire: timestamp("expire").notNull(),
});

// Users
export const users = mysqlTable("users", {
    id: varchar("id", { length: 255 }).primaryKey(),
    email: text("email").unique(),
    firstName: text("first_name"),
    lastName: text("last_name"),
    profileImageUrl: text("profile_image_url"),
    passwordHash: text("password_hash"),
    role: text("role").default("employee"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// Bookings
export const bookings = mysqlTable("bookings", {
    id: varchar("id", { length: 255 }).primaryKey(),
    theatreName: text("theatre_name").notNull(),
    timeSlot: text("time_slot").notNull(),
    guests: int("guests").notNull(),
    customerName: text("customer_name").notNull(),
    phoneNumber: text("phone_number"),
    age: int("age"),
    totalAmount: double("total_amount").notNull().default(0),
    cashAmount: double("cash_amount").notNull().default(0),
    upiAmount: double("upi_amount").notNull().default(0),
    snacksAmount: double("snacks_amount").notNull().default(0),
    snacksCash: double("snacks_cash").notNull().default(0),
    snacksUpi: double("snacks_upi").notNull().default(0),
    bookingDate: text("booking_date").notNull(),
    isEighteenPlus: boolean("is_eighteen_plus").notNull().default(true),
    eighteenPlusReason: text("eighteen_plus_reason"),
    eighteenPlusDescription: text("eighteen_plus_description"),
    visited: boolean("visited").notNull().default(true),
    visitedReason: text("visited_reason"),
    visitedDescription: text("visited_description"),
    repeatCount: int("repeat_count").notNull().default(0),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
    // Refund fields
    refundStatus: text("refund_status").default('none'),
    refundAmount: double("refund_amount").notNull().default(0),
    refundReason: text("refund_reason"),
    refundedAt: text("refunded_at"),
    refundRequestedBy: varchar("refund_requested_by", { length: 255 }).references(() => users.id),
    refundApprovedBy: varchar("refund_approved_by", { length: 255 }).references(() => users.id),
    // Review flag
    reviewFlag: boolean("review_flag").notNull().default(false),
    // CDL fields
    cdlLinkId: text("cdl_link_id"),
    cdlCompleted: boolean("cdl_completed").notNull().default(false),
    cdlSubmissionId: text("cdl_submission_id"),
    // Lock flag
    isLocked: boolean("is_locked").notNull().default(false),
    // Google Calendar
    googleEventId: text("google_event_id"),

    // Reminder system fields
    confirmationSent: boolean("confirmation_sent").notNull().default(false),
    reminderDayBeforeSent: boolean("reminder_day_before_sent").notNull().default(false),
    reminderOneHourSent: boolean("reminder_one_hour_sent").notNull().default(false),
    reminderHalfHourSent: boolean("reminder_half_hour_sent").notNull().default(false),
    bookingCreatedAt: timestamp("booking_created_at").defaultNow(),

    // Confirmation tracking
    confirmationAttempts: int("confirmation_attempts").notNull().default(0),
    confirmationLastAttempt: text("confirmation_last_attempt"),
    confirmationFailureReason: text("confirmation_failure_reason"),
    confirmationNextRetry: text("confirmation_next_retry"),

    // Show time fields
    showDate: text("show_date"),
    showStartTime: text("show_start_time"),
    showEndTime: text("show_end_time"),
});

// Expenses
export const expenses = mysqlTable("expenses", {
    id: varchar("id", { length: 255 }).primaryKey(),
    category: text("category").notNull(),
    description: text("description").notNull(),
    amount: double("amount").notNull(),
    expenseDate: text("expense_date").notNull(),
    paidCash: double("paid_cash"),
    paidUpi: double("paid_upi"),
    paidVia: text("paid_via"),
    creatorName: text("creator_name"),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
});

// Ad Spends
export const adSpends = mysqlTable("ad_spends", {
    id: varchar("id", { length: 255 }).primaryKey(),
    date: text("date").notNull(),
    platform: text("platform").notNull().default('Meta Ads'),
    campaignName: text("campaign_name").notNull(),
    adSetName: text("ad_set_name"),
    adName: text("ad_name"),
    adSpend: double("ad_spend").notNull().default(0),
    totalLeads: int("total_leads").notNull().default(0),
    goodLeads: int("good_leads").notNull().default(0),
    badLeads: int("bad_leads").notNull().default(0),
    salesCount: int("sales_count"),
    revenue: double("revenue"),
    impressions: int("impressions"),
    clicks: int("clicks"),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
});

// Leave Applications
export const leaveApplications = mysqlTable("leave_applications", {
    id: varchar("id", { length: 255 }).primaryKey(),
    userId: varchar("user_id", { length: 255 }).references(() => users.id).notNull(),
    leaveType: text("leave_type").notNull().default('PTO'),
    startDate: text("start_date").notNull(),
    endDate: text("end_date").notNull(),
    partialDay: text("partial_day"),
    reason: text("reason").notNull(),
    keysHolderId: varchar("keys_holder_id", { length: 255 }).references(() => users.id),
    keysHolderName: text("keys_holder_name"),
    coverageById: varchar("coverage_by_id", { length: 255 }).references(() => users.id),
    coverageByName: text("coverage_by_name"),
    attachDocumentUrl: text("attach_document_url"),
    compOffUsed: boolean("comp_off_used").default(false),
    status: text("status").default("pending"),
    overrideOneDayRule: boolean("override_one_day_rule").default(false),
    overrideReason: text("override_reason"),
    reviewedBy: varchar("reviewed_by", { length: 255 }).references(() => users.id),
    reviewedAt: text("reviewed_at"),
    createdAt: timestamp("created_at").defaultNow(),
});

// Leave Types
export const leaveTypes = mysqlTable("leave_types", {
    id: varchar("id", { length: 255 }).primaryKey(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    defaultAnnual: int("default_annual").notNull().default(0),
    active: boolean("active").notNull().default(true),
});

// Leave Balances
export const leaveBalances = mysqlTable("leave_balances", {
    id: varchar("id", { length: 255 }).primaryKey(),
    userId: varchar("user_id", { length: 255 }).references(() => users.id).notNull(),
    leaveTypeCode: text("leave_type_code").notNull(),
    year: int("year").notNull(),
    allocated: double("allocated").notNull().default(0),
    used: double("used").notNull().default(0),
    carriedOver: double("carried_over").notNull().default(0),
});

// Notifications
export const notifications = mysqlTable("notifications", {
    id: varchar("id", { length: 255 }).primaryKey(),
    userId: varchar("user_id", { length: 255 }).references(() => users.id).notNull(),
    title: text("title").notNull(),
    body: text("body"),
    type: text("type").default('leave'),
    isRead: boolean("is_read").notNull().default(false),
    relatedType: text("related_type"),
    relatedId: text("related_id"),
    createdAt: timestamp("created_at").defaultNow(),
});

// Activity Logs
export const activityLogs = mysqlTable("activity_logs", {
    id: varchar("id", { length: 255 }).primaryKey(),
    userId: varchar("user_id", { length: 255 }).references(() => users.id).notNull(),
    action: text("action").notNull(),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id"),
    details: text("details"),
    createdAt: timestamp("created_at").defaultNow(),
});

// Calendar Events
export const calendarEvents = mysqlTable("calendar_events", {
    id: varchar("id", { length: 255 }).primaryKey(),
    bookingId: varchar("booking_id", { length: 255 }).references(() => bookings.id).notNull(),
    title: text("title").notNull(),
    description: text("description"),
    startTime: text("start_time").notNull(),
    endTime: text("end_time").notNull(),
    location: text("location"),
    status: text("status").default("confirmed"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// Sales Reports
export const salesReports = mysqlTable("sales_reports", {
    id: varchar("id", { length: 255 }).primaryKey(),
    reportDate: text("report_date").notNull(),
    totalRevenue: double("total_revenue").notNull().default(0),
    foodSales: double("food_sales").notNull().default(0),
    screenSales: double("screen_sales").notNull().default(0),
    totalBookings: int("total_bookings").notNull().default(0),
    totalGuests: int("total_guests").notNull().default(0),
    avgBookingValue: double("avg_booking_value").notNull().default(0),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
});

// Revenue Goals
export const revenueGoals = mysqlTable("revenue_goals", {
    id: varchar("id", { length: 255 }).primaryKey(),
    month: text("month").notNull(),
    goalAmount: int("goal_amount").notNull(),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// Daily Income
export const dailyIncome = mysqlTable("daily_income", {
    id: varchar("id", { length: 255 }).primaryKey(),
    date: text("date").notNull(),
    numberOfShows: int("number_of_shows").notNull(),
    cashReceived: double("cash_received").notNull().default(0),
    upiReceived: double("upi_received").notNull().default(0),
    otherPayments: double("other_payments").notNull().default(0),
    notes: text("notes"),
    adjustedShows: int("adjusted_shows"),
    adjustedRevenue: double("adjusted_revenue"),
    refundTotal: double("refund_total"),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// Customer Tickets
export const customerTickets = mysqlTable("customer_tickets", {
    id: varchar("id", { length: 255 }).primaryKey(),
    bookingId: varchar("booking_id", { length: 255 }).references(() => bookings.id).notNull(),
    reason: text("reason").notNull(),
    notes: text("notes"),
    timeSlot: text("time_slot"),
    status: text("status").default("open"),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
    deletedAt: timestamp("deleted_at", { mode: "string" }),
});

// Reviews
export const reviews = mysqlTable("reviews", {
    id: varchar("id", { length: 255 }).primaryKey(),
    bookingId: varchar("booking_id", { length: 255 }).references(() => bookings.id).notNull(),
    phone: text("phone"),
    name: text("name"),
    token: text("token").notNull(),
    status: text("status").default("pending"),
    requestedAt: timestamp("requested_at").defaultNow(),
    submittedAt: text("submitted_at"), // Keep as text for now if ISO string
    verifiedAt: text("verified_at"),
    verificationMethod: text("verification_method"),
    gmapsPlaceId: text("gmaps_place_id"),
    gmapsReviewId: text("gmaps_review_id"),
    note: text("note"),
});

// Lead Info
export const leadInfos = mysqlTable("lead_infos", {
    id: varchar("id", { length: 255 }).primaryKey(),
    date: text("date").notNull(),
    shift: text("shift").notNull(),
    source: text("source").notNull(),
    totalLeads: int("total_leads").notNull().default(0),
    goodLeads: int("good_leads").notNull().default(0),
    badLeads: int("bad_leads").notNull().default(0),
    callsMade: int("calls_made").notNull().default(0),
    description: text("description"),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
});

export const insertLeadInfoSchema = createInsertSchema(leadInfos).omit({
    id: true,
    createdBy: true,
    createdAt: true,
}).extend({
    date: z.string().min(1),
    shift: z.string().min(1),
    source: z.string().min(1),
    totalLeads: z.coerce.number().min(0),
    goodLeads: z.coerce.number().min(0),
    badLeads: z.coerce.number().min(0),
    callsMade: z.coerce.number().min(0),
    description: z.string().optional(),
});


// Feedbacks
export const feedbacks = mysqlTable("feedbacks", {
    id: varchar("id", { length: 255 }).primaryKey(),
    bookingId: varchar("booking_id", { length: 255 }).references(() => bookings.id).notNull(),
    bookingDate: text("booking_date"),
    timeSlot: text("time_slot"),
    theatreName: text("theatre_name"),
    customerName: text("customer_name"),
    phoneNumber: text("phone_number"),
    collected: boolean("collected").notNull().default(true),
    reason: text("reason"),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// Follow Ups
export const followUps = mysqlTable("follow_ups", {
    id: varchar("id", { length: 255 }).primaryKey(),
    bookingId: varchar("booking_id", { length: 255 }).references(() => bookings.id),
    customerName: text("customer_name"),
    phoneNumber: text("phone_number"),
    reason: text("reason"),
    type: text("type").default('feedback'),
    status: text("status").default('pending'),
    dueAt: text("due_at"),
    completedAt: text("completed_at"),
    notifiedOverdueAt: text("notified_overdue_at"),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// Configurations
export const configurations = mysqlTable("configurations", {
    key: varchar("key", { length: 255 }).primaryKey(),
    value: text("value").notNull(),
    updatedBy: varchar("updated_by", { length: 255 }).references(() => users.id),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// Login Tracker
export const loginTracker = mysqlTable("login_tracker", {
    id: varchar("id", { length: 255 }).primaryKey(),
    userId: varchar("user_id", { length: 255 }).references(() => users.id).notNull(),
    email: text("email"),
    loginTime: text("login_time").notNull(),
    logoutTime: text("logout_time"),
    sessionDurationSec: int("session_duration_sec"),
    deviceType: text("device_type"),
    userAgent: text("user_agent"),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at").defaultNow(),
});

// Refund Requests
export const refundRequests = mysqlTable("refund_requests", {
    id: varchar("id", { length: 255 }).primaryKey(),
    bookingId: varchar("booking_id", { length: 255 }).references(() => bookings.id).notNull(),
    amount: double("amount").notNull().default(0),
    reason: text("reason").notNull(),
    status: text("status").notNull().default('pending'),
    requestedBy: varchar("requested_by", { length: 255 }).references(() => users.id).notNull(),
    approvedBy: varchar("approved_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// Reschedules
export const reschedules = mysqlTable("reschedules", {
    id: varchar("id", { length: 255 }).primaryKey(),
    bookingId: varchar("booking_id", { length: 255 }).references(() => bookings.id).notNull(),
    oldDate: text("old_date").notNull(),
    oldTimeSlot: text("old_time_slot").notNull(),
    newDate: text("new_date").notNull(),
    newTimeSlot: text("new_time_slot").notNull(),
    reason: text("reason").notNull(),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
});

// Google Tokens
export const googleTokens = mysqlTable("google_tokens", {
    id: varchar("id", { length: 255 }).primaryKey(),
    access_token: text("access_token"),
    refresh_token: text("refresh_token"),
    expiry_date: bigint("expiry_date", { mode: "number" }),
    token_type: text("token_type").default('Bearer'),
    scope: text("scope"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// Notes
export const notes = mysqlTable("notes", {
    id: varchar("id", { length: 255 }).primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    reminderDate: text("reminder_date"),
    status: text("status").default('pending'),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id).notNull(),
    assignedEmployees: text("assigned_employees"),
    bookingId: varchar("booking_id", { length: 255 }).references(() => bookings.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// Infrastructure Issues
export const infrastructureIssues = mysqlTable("infrastructure_issues", {
    id: varchar("id", { length: 255 }).primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    customerDetails: text("customer_details"),
    assignedEmployee: varchar("assigned_employee", { length: 255 }).references(() => users.id),
    expectedCompletionDate: text("expected_completion_date"),
    status: text("status").default('In-progress'),
    rootCause: text("root_cause"),
    resolutionSteps: text("resolution_steps"),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id).notNull(),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// Tasks
export const tasks = mysqlTable("tasks", {
    id: varchar("id", { length: 255 }).primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    assignedUsers: text("assigned_users"),
    status: text("status").default('pending'),
    notes: text("notes"),
    date: text("date").notNull(),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id).notNull(),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// Calendar Watch Channels
export const calendarWatchChannels = mysqlTable("calendar_watch_channels", {
    id: varchar("id", { length: 255 }).primaryKey(),
    channelId: text("channel_id").notNull().unique(),
    resourceId: text("resource_id").notNull(),
    calendarId: text("calendar_id").notNull().default('primary'),
    expiration: bigint("expiration", { mode: "number" }).notNull(),
    syncToken: text("sync_token"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// Calendar Sync Logs
export const calendarSyncLogs = mysqlTable("calendar_sync_logs", {
    id: varchar("id", { length: 255 }).primaryKey(),
    timestamp: text("timestamp").notNull().default(sql`CURRENT_TIMESTAMP`),
    operation: text("operation").notNull(),
    status: text("status").notNull(),
    details: text("details"),
    eventId: text("event_id"),
    bookingId: varchar("booking_id", { length: 255 }).references(() => bookings.id),
    errorMessage: text("error_message"),
    durationMs: int("duration_ms"),
    createdAt: timestamp("created_at").defaultNow(),
});

// Infrastructure Issue Comments
export const infrastructureIssueComments = mysqlTable("infrastructure_issue_comments", {
    id: varchar("id", { length: 255 }).primaryKey(),
    issueId: varchar("issue_id", { length: 255 }).references(() => infrastructureIssues.id).notNull(),
    comment: text("comment").notNull(),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id).notNull(),
    createdAt: timestamp("created_at").defaultNow(),
});

// Payroll Tables
export const employeeProfiles = mysqlTable("employee_profiles", {
    id: varchar("id", { length: 255 }).primaryKey(),
    userId: varchar("user_id", { length: 255 }).references(() => users.id).notNull(),
    designation: text("designation"),
    roleTitle: text("role_title"),
    doj: text("doj"),
    ctcAnnual: double("ctc_annual").notNull().default(0),
    pan: text("pan"),
    uan: text("uan"),
    pfNumber: text("pf_number"),
    bankAccountName: text("bank_account_name"),
    bankAccountNumber: text("bank_account_number"),
    ifsc: text("ifsc"),
    bankName: text("bank_name"),
    branch: text("branch"),
    documentsJson: text("documents_json"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

export const payrollSettings = mysqlTable("payroll_settings", {
    id: varchar("id", { length: 255 }).primaryKey(),
    basicPercent: double("basic_percent").notNull().default(40),
    basicAmountMonthly: double("basic_amount_monthly").default(0),
    hraPercent: double("hra_percent").notNull().default(20),
    allowancePercent: double("allowance_percent").notNull().default(35),
    ltaPercent: double("lta_percent").notNull().default(5),
    pfPercent: double("pf_percent").notNull().default(12),
    professionalTaxAmount: double("professional_tax_amount").notNull().default(200),
    roundingMode: text("rounding_mode").notNull().default('nearest'),
    roundingTo: int("rounding_to").notNull().default(1),
    otRatePerHour: double("ot_rate_per_hour").notNull().default(100),
    otRatePerHalfHour: double("ot_rate_per_half_hour").notNull().default(60),
    otDailyCap: double("ot_daily_cap").default(0),
    otMonthlyCap: double("ot_monthly_cap").default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    updatedBy: varchar("updated_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

export const employeePayrollSettings = mysqlTable("employee_payroll_settings", {
    id: varchar("id", { length: 255 }).primaryKey(),
    employeeId: varchar("employee_id", { length: 255 }).references(() => users.id).notNull().unique(),
    basicPercent: double("basic_percent").notNull().default(40),
    basicAmountMonthly: double("basic_amount_monthly").default(0),
    hraPercent: double("hra_percent").notNull().default(20),
    allowancePercent: double("allowance_percent").notNull().default(35),
    ltaPercent: double("lta_percent").notNull().default(5),
    pfPercent: double("pf_percent").notNull().default(12),
    professionalTaxAmount: double("professional_tax_amount").notNull().default(200),
    roundingMode: text("rounding_mode").notNull().default('nearest'),
    roundingTo: int("rounding_to").notNull().default(1),
    otRatePerHour: double("ot_rate_per_hour").notNull().default(100),
    otRatePerHalfHour: double("ot_rate_per_half_hour").notNull().default(60),
    otDailyCap: double("ot_daily_cap").default(0),
    otMonthlyCap: double("ot_monthly_cap").default(0),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    updatedBy: varchar("updated_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

export const commissionRules = mysqlTable("commission_rules", {
    id: varchar("id", { length: 255 }).primaryKey(),
    employeeId: varchar("employee_id", { length: 255 }).references(() => users.id).notNull(),
    thresholdType: text("threshold_type").notNull().default('shows'),
    thresholdValue: double("threshold_value").notNull().default(0),
    percentage: double("percentage").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow(),
});

export const commissions = mysqlTable("commissions", {
    id: varchar("id", { length: 255 }).primaryKey(),
    employeeId: varchar("employee_id", { length: 255 }).references(() => users.id).notNull(),
    month: text("month").notNull(),
    amount: double("amount").notNull().default(0),
    description: text("description"),
    date: text("date").notNull(),
    type: text("type").notNull().default('manual'),
    ruleId: varchar("rule_id", { length: 255 }).references(() => commissionRules.id),
    createdAt: timestamp("created_at").defaultNow(),
});

export const overtimeRequests = mysqlTable("overtime_requests", {
    id: varchar("id", { length: 255 }).primaryKey(),
    employeeId: varchar("employee_id", { length: 255 }).references(() => users.id).notNull(),
    month: text("month").notNull(),
    hours: double("hours").notNull().default(0),
    reason: text("reason"),
    status: text("status").notNull().default('pending'),
    approvedHours: double("approved_hours"),
    amount: double("amount"),
    approvedBy: varchar("approved_by", { length: 255 }).references(() => users.id),
    approvedAt: text("approved_at"),
    createdAt: timestamp("created_at").defaultNow(),
});

export const payslips = mysqlTable("payslips", {
    id: varchar("id", { length: 255 }).primaryKey(),
    employeeId: varchar("employee_id", { length: 255 }).references(() => users.id).notNull(),
    month: text("month").notNull(),
    version: int("version").notNull().default(1),
    grossEarnings: double("gross_earnings").notNull().default(0),
    totalDeductions: double("total_deductions").notNull().default(0),
    netPay: double("net_pay").notNull().default(0),
    netPayWords: text("net_pay_words"),
    roundingAdjustment: double("rounding_adjustment").notNull().default(0),
    filePath: text("file_path"),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
});

export const payslipItems = mysqlTable("payslip_items", {
    id: varchar("id", { length: 255 }).primaryKey(),
    payslipId: varchar("payslip_id", { length: 255 }).references(() => payslips.id).notNull(),
    category: text("category").notNull(),
    label: text("label").notNull(),
    amount: double("amount").notNull().default(0),
    meta: text("meta"),
});

export const payslipDownloads = mysqlTable("payslip_downloads", {
    id: varchar("id", { length: 255 }).primaryKey(),
    payslipId: varchar("payslip_id", { length: 255 }).references(() => payslips.id).notNull(),
    userId: varchar("user_id", { length: 255 }).references(() => users.id).notNull(),
    downloadedAt: timestamp("downloaded_at").defaultNow(),
});

export const employeeMonthlyAdjustments = mysqlTable("employee_monthly_adjustments", {
    id: varchar("id", { length: 255 }).primaryKey(),
    employeeId: varchar("employee_id", { length: 255 }).references(() => users.id).notNull(),
    month: text("month").notNull(),
    overtimeAllowance: double("overtime_allowance").notNull().default(0),
    leavesDays: double("leaves_days").notNull().default(0),
    lopDays: double("lop_days").notNull().default(0),
    basicAmount: double("basic_amount").notNull().default(0),
    commissionAmount: double("commission_amount").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// Cash Management
export const venueSettings = mysqlTable("venue_settings", {
    id: varchar("id", { length: 255 }).primaryKey(),
    venueName: text("venue_name").notNull(),
    timezone: text("timezone").notNull().default('Asia/Kolkata'),
    currency: text("currency").notNull().default('INR'),
    updatedBy: varchar("updated_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

export const cashTransactions = mysqlTable("cash_transactions", {
    id: varchar("id", { length: 255 }).primaryKey(),
    amountCents: int("amount_cents").notNull(),
    currency: text("currency").notNull().default('INR'),
    transactionType: text("transaction_type").notNull(),
    employeeId: varchar("employee_id", { length: 255 }).references(() => users.id).notNull(),
    bookingId: varchar("booking_id", { length: 255 }).references(() => bookings.id),
    paymentSource: text("payment_source"),
    note: text("note"),
    reconciled: boolean("reconciled").notNull().default(false),
    reconciledAt: text("reconciled_at"),
    handinId: text("handin_id"),
    metadata: text("metadata"),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const cashHandins = mysqlTable("cash_handins", {
    id: varchar("id", { length: 255 }).primaryKey(),
    employeeId: varchar("employee_id", { length: 255 }).references(() => users.id).notNull(),
    handinDate: text("handin_date").notNull(),
    reportedTotalCents: int("reported_total_cents").notNull(),
    countedTotalCents: int("counted_total_cents").notNull(),
    varianceCents: int("variance_cents").notNull(),
    currency: text("currency").notNull().default('INR'),
    status: text("status").notNull().default('pending'),
    varianceReason: text("variance_reason"),
    processedBy: varchar("processed_by", { length: 255 }).references(() => users.id),
    processedAt: text("processed_at"),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id).notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

export const cashHandinItems = mysqlTable("cash_handin_items", {
    id: varchar("id", { length: 255 }).primaryKey(),
    handinId: varchar("handin_id", { length: 255 }).references(() => cashHandins.id).notNull(),
    transactionId: varchar("transaction_id", { length: 255 }).references(() => cashTransactions.id).notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Re-export Zod schemas (they are DB-agnostic mostly, but we should check if they need adjustment)
// We can reuse the same Zod schemas as they validate JS objects, not DB columns directly.
// However, we need to make sure we export them.
// For simplicity, we will copy the Zod schema definitions or import them if possible.
// Since we are creating a separate file, we should copy them to avoid circular dependencies or type mismatches if we change the base schema.
// But to keep it DRY, we can try to reuse the Zod schemas from the original file if they don't depend on the table objects.
// The original file uses `createInsertSchema(table)`, so they DO depend on the table objects.
// So we must redefine them using the new mysqlTable objects.

export const insertBookingSchema = createInsertSchema(bookings).omit({
    id: true,
    createdBy: true,
    createdAt: true,
    updatedAt: true,
    repeatCount: true,
    refundStatus: true,
    refundAmount: true,
    refundReason: true,
    refundedAt: true,
    refundRequestedBy: true,
    refundApprovedBy: true,
}).extend({
    guests: z.coerce.number().min(1),
    customerName: z.string().min(1, "Customer name is required"),
    phoneNumber: z.string().min(10).max(15).optional(),
    age: z.coerce.number().min(1).max(120).optional(),
    totalAmount: z.coerce.number().min(0),
    cashAmount: z.coerce.number().min(0),
    upiAmount: z.coerce.number().min(0),
    snacksAmount: z.coerce.number().min(0).optional(),
    snacksCash: z.coerce.number().min(0).optional(),
    snacksUpi: z.coerce.number().min(0).optional(),
    isEighteenPlus: z.boolean().default(true),
    eighteenPlusReason: z.string().optional(),
    eighteenPlusDescription: z.string().optional(),
    visited: z.boolean().default(true),
    visitedReason: z.string().optional(),
    visitedDescription: z.string().optional(),
});

export const insertExpenseSchema = createInsertSchema(expenses).omit({
    id: true,
    createdBy: true,
    createdAt: true,
}).extend({
    amount: z.coerce.number().min(0),
    creatorName: z.string().optional(),
    paidCash: z.coerce.number().optional(),
    paidUpi: z.coerce.number().optional(),
    paidVia: z.enum(['cash', 'upi', 'both']).optional(),
});

export const insertAdSpendSchema = createInsertSchema(adSpends).omit({
    id: true,
    createdBy: true,
    createdAt: true,
}).extend({
    date: z.string().min(1),
    platform: z.string().min(1).default('Meta Ads'),
    campaignName: z.string().min(1),
    adSetName: z.string().optional(),
    adName: z.string().optional(),
    adSpend: z.coerce.number().min(0),
    totalLeads: z.coerce.number().min(0),
    goodLeads: z.coerce.number().min(0),
    badLeads: z.coerce.number().min(0),
    salesCount: z.coerce.number().min(0).optional(),
    revenue: z.coerce.number().min(0).optional(),
    impressions: z.coerce.number().min(0).optional(),
    clicks: z.coerce.number().min(0).optional(),
});

export const insertLeaveApplicationSchema = createInsertSchema(leaveApplications).omit({
    id: true,
    userId: true,
    status: true,
    reviewedBy: true,
    reviewedAt: true,
    createdAt: true,
}).extend({
    leaveType: z.string().min(1),
    partialDay: z.string().optional(),
    keysHolderId: z.string().optional(),
    keysHolderName: z.string().optional(),
    coverageById: z.string().optional(),
    coverageByName: z.string().optional(),
    attachDocumentUrl: z.string().url().optional(),
    compOffUsed: z.boolean().optional(),
    overrideOneDayRule: z.boolean().optional(),
    overrideReason: z.string().optional(),
});

export const upsertUserSchema = createInsertSchema(users).pick({
    id: true,
    email: true,
    firstName: true,
    lastName: true,
    profileImageUrl: true,
    role: true,
});

export const insertCalendarEventSchema = createInsertSchema(calendarEvents).omit({
    id: true,
    createdAt: true,
    updatedAt: true,
});

export const insertSalesReportSchema = createInsertSchema(salesReports).omit({
    id: true,
    createdBy: true,
    createdAt: true,
});

export const insertDailyIncomeSchema = createInsertSchema(dailyIncome).omit({
    id: true,
    createdBy: true,
    createdAt: true,
    updatedAt: true,
    adjustedShows: true,
    adjustedRevenue: true,
    refundTotal: true,
}).extend({
    date: z.string().min(1),
    numberOfShows: z.coerce.number().min(1),
    cashReceived: z.coerce.number().min(0),
    upiReceived: z.coerce.number().min(0),
    otherPayments: z.coerce.number().min(0),
    notes: z.string().optional(),
});

export const insertConfigurationSchema = createInsertSchema(configurations).omit({
    updatedAt: true,
});

export const insertCustomerTicketSchema = createInsertSchema(customerTickets).omit({
    id: true,
    createdAt: true,
    updatedAt: true,
    deletedAt: true,
    createdBy: true,
});

export const insertRevenueGoalSchema = createInsertSchema(revenueGoals).omit({
    id: true,
    createdBy: true,
    createdAt: true,
    updatedAt: true,
}).extend({
    month: z.string().regex(/^\d{4}-\d{2}$/, "Month must be in YYYY-MM format"),
    goalAmount: z.coerce.number().min(1, "Goal amount must be greater than 0"),
});

export const insertNoteSchema = createInsertSchema(notes).omit({
    id: true,
    createdAt: true,
    updatedAt: true,
    createdBy: true,
}).extend({
    title: z.string().min(1, "Title is required"),
    description: z.string().optional(),
    reminderDate: z.string().optional(),
    status: z.enum(['pending', 'complete']).default('pending'),
    assignedEmployees: z.string().optional(),
});

export const insertInfrastructureIssueSchema = createInsertSchema(infrastructureIssues).omit({
    id: true,
    createdAt: true,
    updatedAt: true,
    createdBy: true,
}).extend({
    title: z.string().min(1, "Title is required"),
    description: z.string().optional(),
    customerDetails: z.string().optional(),
    assignedEmployee: z.string().optional(),
    expectedCompletionDate: z.string().optional(),
    status: z.enum(['In-progress', 'Started', 'Completed']).default('In-progress'),
    rootCause: z.string().optional(),
    resolutionSteps: z.string().optional(),
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
    id: true,
    createdAt: true,
    updatedAt: true,
    createdBy: true,
}).extend({
    title: z.string().min(1, "Title is required"),
    description: z.string().optional(),
    assignedUsers: z.string().optional(),
    status: z.enum(['pending', 'in-progress', 'completed']).default('pending'),
    notes: z.string().optional(),
    date: z.string().min(1, "Date is required"),
});

export const insertInfrastructureIssueCommentSchema = createInsertSchema(infrastructureIssueComments).omit({
    id: true,
    createdAt: true,
    createdBy: true,
}).extend({
    issueId: z.string().min(1, "Issue ID is required"),
    comment: z.string().min(1, "Comment is required"),
});

export const insertMonthlyAdjustmentSchema = createInsertSchema(employeeMonthlyAdjustments).omit({
    id: true,
    createdAt: true,
    updatedAt: true,
}).extend({
    employeeId: z.string().min(1),
    month: z.string().regex(/^\d{4}-\d{2}$/),
    overtimeAllowance: z.coerce.number().min(0),
    leavesDays: z.coerce.number().min(0).optional(),
    lopDays: z.coerce.number().min(0).optional(),
    basicAmount: z.coerce.number().min(0).optional(),
    commissionAmount: z.coerce.number().min(0).optional(),
});

export const insertEmployeeProfileSchema = createInsertSchema(employeeProfiles).omit({
    id: true,
    createdAt: true,
    updatedAt: true,
}).extend({
    userId: z.string().min(1),
    ctcAnnual: z.coerce.number().min(0),
});

export const insertPayrollSettingsSchema = createInsertSchema(payrollSettings).omit({
    id: true,
    createdAt: true,
    updatedAt: true,
    createdBy: true,
    updatedBy: true,
}).extend({
    basicPercent: z.coerce.number().min(0),
    hraPercent: z.coerce.number().min(0),
    allowancePercent: z.coerce.number().min(0),
    ltaPercent: z.coerce.number().min(0),
    pfPercent: z.coerce.number().min(0),
    professionalTaxAmount: z.coerce.number().min(0),
    roundingMode: z.enum(['nearest', 'up', 'down']).default('nearest'),
    roundingTo: z.coerce.number().min(1),
    otRatePerHour: z.coerce.number().min(0),
    otRatePerHalfHour: z.coerce.number().min(0),
    otDailyCap: z.coerce.number().min(0).optional(),
    otMonthlyCap: z.coerce.number().min(0).optional(),
});

export const insertEmployeePayrollSettingsSchema = createInsertSchema(employeePayrollSettings).omit({
    id: true,
    createdAt: true,
    updatedAt: true,
    createdBy: true,
    updatedBy: true,
}).extend({
    employeeId: z.string().min(1),
    basicPercent: z.coerce.number().min(0),
    hraPercent: z.coerce.number().min(0),
    allowancePercent: z.coerce.number().min(0),
    ltaPercent: z.coerce.number().min(0),
    pfPercent: z.coerce.number().min(0),
    professionalTaxAmount: z.coerce.number().min(0),
    roundingMode: z.enum(['nearest', 'up', 'down']).default('nearest'),
    roundingTo: z.coerce.number().min(1),
    otRatePerHour: z.coerce.number().min(0),
    otRatePerHalfHour: z.coerce.number().min(0),
    otDailyCap: z.coerce.number().min(0).optional(),
    otMonthlyCap: z.coerce.number().min(0).optional(),
});

export const insertCommissionRuleSchema = createInsertSchema(commissionRules).omit({
    id: true,
    createdAt: true,
}).extend({
    employeeId: z.string().min(1),
    thresholdType: z.enum(['shows', 'revenue']).default('shows'),
    thresholdValue: z.coerce.number().min(0),
    percentage: z.coerce.number().min(0).max(100),
});

export const insertCommissionSchema = createInsertSchema(commissions).omit({
    id: true,
    createdAt: true,
}).extend({
    employeeId: z.string().min(1),
    month: z.string().regex(/^\d{4}-\d{2}$/),
    amount: z.coerce.number().min(0),
    description: z.string().optional(),
    date: z.string().min(1),
    type: z.enum(['manual', 'threshold']).default('manual'),
    ruleId: z.string().optional(),
});

export const insertOvertimeRequestSchema = createInsertSchema(overtimeRequests).omit({
    id: true,
    approvedBy: true,
    approvedAt: true,
    amount: true,
    createdAt: true,
    status: true,
}).extend({
    employeeId: z.string().min(1),
    month: z.string().regex(/^\d{4}-\d{2}$/),
    hours: z.coerce.number().min(0),
    reason: z.string().optional(),
});

export const insertVenueSettingsSchema = createInsertSchema(venueSettings).omit({
    id: true,
    createdAt: true,
    updatedAt: true,
}).extend({
    venueName: z.string().min(1),
    timezone: z.string().min(1),
    currency: z.string().min(3).max(3),
});

export const insertCashTransactionSchema = createInsertSchema(cashTransactions).omit({
    id: true,
    createdAt: true,
    reconciledAt: true,
    handinId: true,
}).extend({
    amountCents: z.number().int(),
    currency: z.string().min(3).max(3),
    transactionType: z.enum(['collected', 'refund', 'adjustment', 'float', 'manual']),
    employeeId: z.string().min(1),
    bookingId: z.string().optional(),
    paymentSource: z.string().optional(),
    note: z.string().optional(),
    metadata: z.string().optional(),
});

export const insertCashHandinSchema = createInsertSchema(cashHandins).omit({
    id: true,
    createdAt: true,
    updatedAt: true,
    processedAt: true,
    processedBy: true,
    status: true,
}).extend({
    employeeId: z.string().min(1),
    handinDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    reportedTotalCents: z.number().int(),
    countedTotalCents: z.number().int(),
    varianceCents: z.number().int(),
    currency: z.string().min(3).max(3),
    varianceReason: z.string().optional(),
});

export const insertCashHandinItemSchema = createInsertSchema(cashHandinItems).omit({
    id: true,
    createdAt: true,
}).extend({
    handinId: z.string().min(1),
    transactionId: z.string().min(1),
});

export const insertPayslipSchema = createInsertSchema(payslips).omit({
    id: true,
    netPayWords: true,
    filePath: true,
    createdBy: true,
    createdAt: true,
}).extend({
    employeeId: z.string().min(1),
    month: z.string().regex(/^\d{4}-\d{2}$/),
});

// Export types
export type UpsertUser = z.infer<typeof upsertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Booking = typeof bookings.$inferSelect;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type Expense = typeof expenses.$inferSelect;
export type InsertLeadInfo = z.infer<typeof insertLeadInfoSchema>;
export type LeadInfo = typeof leadInfos.$inferSelect;
export type InsertAdSpend = z.infer<typeof insertAdSpendSchema>;
export type AdSpend = typeof adSpends.$inferSelect;
export type InsertConfiguration = z.infer<typeof insertConfigurationSchema>;
export type Configuration = typeof configurations.$inferSelect;
export type InsertLeaveApplication = z.infer<typeof insertLeaveApplicationSchema>;
export type LeaveApplication = typeof leaveApplications.$inferSelect;
export type LeaveType = typeof leaveTypes.$inferSelect;
export type LeaveBalance = typeof leaveBalances.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertCalendarEvent = z.infer<typeof insertCalendarEventSchema>;
export type CalendarEvent = typeof calendarEvents.$inferSelect;
export type InsertSalesReport = z.infer<typeof insertSalesReportSchema>;
export type SalesReport = typeof salesReports.$inferSelect;
export type InsertDailyIncome = z.infer<typeof insertDailyIncomeSchema>;
export type DailyIncome = typeof dailyIncome.$inferSelect;
export type InsertCustomerTicket = z.infer<typeof insertCustomerTicketSchema>;
export type CustomerTicket = typeof customerTickets.$inferSelect;
export type InsertRevenueGoal = z.infer<typeof insertRevenueGoalSchema>;
export type RevenueGoal = typeof revenueGoals.$inferSelect;
export type RefundRequest = typeof refundRequests.$inferSelect;
export type InsertNote = z.infer<typeof insertNoteSchema>;
export type Note = typeof notes.$inferSelect;
export type InsertInfrastructureIssue = z.infer<typeof insertInfrastructureIssueSchema>;
export type InfrastructureIssue = typeof infrastructureIssues.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type Task = typeof tasks.$inferSelect;
export type InsertInfrastructureIssueComment = z.infer<typeof insertInfrastructureIssueCommentSchema>;
export type InfrastructureIssueComment = typeof infrastructureIssueComments.$inferSelect;

// Payroll types
export type EmployeeProfile = typeof employeeProfiles.$inferSelect;
export type InsertEmployeeProfile = z.infer<typeof insertEmployeeProfileSchema>;
export type PayrollSettings = typeof payrollSettings.$inferSelect;
export type InsertPayrollSettings = z.infer<typeof insertPayrollSettingsSchema>;
export type CommissionRule = typeof commissionRules.$inferSelect;
export type InsertCommissionRule = z.infer<typeof insertCommissionRuleSchema>;
export type Commission = typeof commissions.$inferSelect;
export type InsertCommission = z.infer<typeof insertCommissionSchema>;
export type OvertimeRequest = typeof overtimeRequests.$inferSelect;
export type InsertOvertimeRequest = z.infer<typeof insertOvertimeRequestSchema>;
export type Payslip = typeof payslips.$inferSelect;
export type InsertPayslip = z.infer<typeof insertPayslipSchema>;

// Cash management types
export type VenueSettings = typeof venueSettings.$inferSelect;
export type InsertVenueSettings = z.infer<typeof insertVenueSettingsSchema>;
export type CashTransaction = typeof cashTransactions.$inferSelect;
export type InsertCashTransaction = z.infer<typeof insertCashTransactionSchema>;
export type CashHandin = typeof cashHandins.$inferSelect;
export type InsertCashHandin = z.infer<typeof insertCashHandinSchema>;
export type CashHandinItem = typeof cashHandinItems.$inferSelect;
export type InsertCashHandinItem = z.infer<typeof insertCashHandinItemSchema>;

/* ---------------- CDL FEATURE SCHEMAS ---------------- */
// Import and re-export all CDL schemas
export * from './cdl-schema';

