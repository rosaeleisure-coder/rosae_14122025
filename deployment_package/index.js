var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc2) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc2 = __getOwnPropDesc(from, key)) || desc2.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// shared/schema.ts
var schema_exports = {};
__export(schema_exports, {
  activityLogs: () => activityLogs,
  adSpends: () => adSpends,
  bookings: () => bookings,
  calendarEvents: () => calendarEvents,
  configurations: () => configurations,
  customerTickets: () => customerTickets,
  dailyIncome: () => dailyIncome,
  expenses: () => expenses,
  feedbacks: () => feedbacks,
  followUps: () => followUps,
  googleTokens: () => googleTokens,
  insertAdSpendSchema: () => insertAdSpendSchema,
  insertBookingSchema: () => insertBookingSchema,
  insertCalendarEventSchema: () => insertCalendarEventSchema,
  insertConfigurationSchema: () => insertConfigurationSchema,
  insertCustomerTicketSchema: () => insertCustomerTicketSchema,
  insertDailyIncomeSchema: () => insertDailyIncomeSchema,
  insertExpenseSchema: () => insertExpenseSchema,
  insertLeadInfoSchema: () => insertLeadInfoSchema,
  insertLeaveApplicationSchema: () => insertLeaveApplicationSchema,
  insertRevenueGoalSchema: () => insertRevenueGoalSchema,
  insertSalesReportSchema: () => insertSalesReportSchema,
  leadInfos: () => leadInfos,
  leaveApplications: () => leaveApplications,
  leaveBalances: () => leaveBalances,
  leaveTypes: () => leaveTypes,
  loginTracker: () => loginTracker,
  notifications: () => notifications,
  refundRequests: () => refundRequests,
  revenueGoals: () => revenueGoals,
  reviews: () => reviews,
  salesReports: () => salesReports,
  sessions: () => sessions,
  upsertUserSchema: () => upsertUserSchema,
  users: () => users
});
import { sql } from "drizzle-orm";
import {
  index,
  sqliteTable,
  text,
  integer,
  real
} from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
var sessions, users, bookings, expenses, adSpends, leaveApplications, leaveTypes, leaveBalances, notifications, activityLogs, calendarEvents, salesReports, revenueGoals, dailyIncome, customerTickets, reviews, leadInfos, insertLeadInfoSchema, feedbacks, followUps, configurations, loginTracker, refundRequests, googleTokens, insertBookingSchema, insertExpenseSchema, insertAdSpendSchema, insertLeaveApplicationSchema, upsertUserSchema, insertCalendarEventSchema, insertSalesReportSchema, insertDailyIncomeSchema, insertConfigurationSchema, insertCustomerTicketSchema, insertRevenueGoalSchema;
var init_schema = __esm({
  "shared/schema.ts"() {
    "use strict";
    sessions = sqliteTable(
      "sessions",
      {
        sid: text("sid").primaryKey(),
        sess: text("sess").notNull(),
        expire: text("expire").notNull()
      },
      (table) => [index("IDX_session_expire").on(table.expire)]
    );
    users = sqliteTable("users", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' ||
           substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      email: text("email").unique(),
      firstName: text("first_name"),
      lastName: text("last_name"),
      profileImageUrl: text("profile_image_url"),
      passwordHash: text("password_hash"),
      role: text("role").default("employee"),
      active: integer("active", { mode: "boolean" }).notNull().default(true),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
      updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    bookings = sqliteTable("bookings", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      theatreName: text("theatre_name").notNull(),
      timeSlot: text("time_slot").notNull(),
      guests: integer("guests").notNull(),
      customerName: text("customer_name").notNull(),
      phoneNumber: text("phone_number"),
      age: integer("age"),
      totalAmount: real("total_amount").notNull().default(0),
      cashAmount: real("cash_amount").notNull().default(0),
      upiAmount: real("upi_amount").notNull().default(0),
      snacksAmount: real("snacks_amount").notNull().default(0),
      snacksCash: real("snacks_cash").notNull().default(0),
      snacksUpi: real("snacks_upi").notNull().default(0),
      bookingDate: text("booking_date").notNull(),
      isEighteenPlus: integer("is_eighteen_plus", { mode: "boolean" }).notNull().default(true),
      eighteenPlusReason: text("eighteen_plus_reason"),
      eighteenPlusDescription: text("eighteen_plus_description"),
      visited: integer("visited", { mode: "boolean" }).notNull().default(true),
      visitedReason: text("visited_reason"),
      visitedDescription: text("visited_description"),
      repeatCount: integer("repeat_count").notNull().default(0),
      createdBy: text("created_by").references(() => users.id),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
      updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`),
      // Refund fields
      refundStatus: text("refund_status").default("none"),
      // none | pending | approved | rejected
      refundAmount: real("refund_amount").notNull().default(0),
      refundReason: text("refund_reason"),
      refundedAt: text("refunded_at"),
      refundRequestedBy: text("refund_requested_by").references(() => users.id),
      refundApprovedBy: text("refund_approved_by").references(() => users.id),
      // Review flag to indicate customer has confirmed leaving a review
      reviewFlag: integer("review_flag", { mode: "boolean" }).notNull().default(false)
    });
    expenses = sqliteTable("expenses", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      category: text("category").notNull(),
      description: text("description").notNull(),
      amount: real("amount").notNull(),
      expenseDate: text("expense_date").notNull(),
      // Optional payment breakdown
      paidCash: real("paid_cash"),
      paidUpi: real("paid_upi"),
      // Explicit paid method label: 'cash' | 'upi' | 'both'
      paidVia: text("paid_via"),
      // Name entered in the form for who created this expense
      creatorName: text("creator_name"),
      // Authenticated user id who saved the expense
      createdBy: text("created_by").references(() => users.id),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    adSpends = sqliteTable("ad_spends", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      date: text("date").notNull(),
      // stored as YYYY-MM-DD
      platform: text("platform").notNull().default("Meta Ads"),
      campaignName: text("campaign_name").notNull(),
      adSetName: text("ad_set_name"),
      adName: text("ad_name"),
      adSpend: real("ad_spend").notNull().default(0),
      totalLeads: integer("total_leads").notNull().default(0),
      goodLeads: integer("good_leads").notNull().default(0),
      badLeads: integer("bad_leads").notNull().default(0),
      salesCount: integer("sales_count"),
      // optional
      revenue: real("revenue"),
      // optional
      impressions: integer("impressions"),
      // optional (for funnel)
      clicks: integer("clicks"),
      // optional (for funnel)
      createdBy: text("created_by").references(() => users.id),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    leaveApplications = sqliteTable("leave_applications", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      userId: text("user_id").references(() => users.id).notNull(),
      leaveType: text("leave_type").notNull().default("PTO"),
      startDate: text("start_date").notNull(),
      endDate: text("end_date").notNull(),
      partialDay: text("partial_day"),
      // e.g., 'AM', 'PM', 'HOURS' or null for full day
      reason: text("reason").notNull(),
      // Coverage and keys holder - either id or free text
      keysHolderId: text("keys_holder_id").references(() => users.id),
      keysHolderName: text("keys_holder_name"),
      coverageById: text("coverage_by_id").references(() => users.id),
      coverageByName: text("coverage_by_name"),
      // Attachments and flags
      attachDocumentUrl: text("attach_document_url"),
      compOffUsed: integer("comp_off_used", { mode: "boolean" }).default(false),
      // Approvals and overrides
      status: text("status").default("pending"),
      overrideOneDayRule: integer("override_one_day_rule", { mode: "boolean" }).default(false),
      overrideReason: text("override_reason"),
      reviewedBy: text("reviewed_by").references(() => users.id),
      reviewedAt: text("reviewed_at"),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    leaveTypes = sqliteTable("leave_types", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      code: text("code").notNull(),
      // e.g., 'SICK', 'CASUAL', 'PTO', 'COMPOFF'
      name: text("name").notNull(),
      defaultAnnual: integer("default_annual").notNull().default(0),
      active: integer("active", { mode: "boolean" }).notNull().default(true)
    });
    leaveBalances = sqliteTable("leave_balances", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      userId: text("user_id").references(() => users.id).notNull(),
      leaveTypeCode: text("leave_type_code").notNull(),
      year: integer("year").notNull(),
      allocated: real("allocated").notNull().default(0),
      used: real("used").notNull().default(0),
      carriedOver: real("carried_over").notNull().default(0)
    });
    notifications = sqliteTable("notifications", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      userId: text("user_id").references(() => users.id).notNull(),
      title: text("title").notNull(),
      body: text("body"),
      type: text("type").default("leave"),
      isRead: integer("is_read", { mode: "boolean" }).notNull().default(false),
      relatedType: text("related_type"),
      relatedId: text("related_id"),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    activityLogs = sqliteTable("activity_logs", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      userId: text("user_id").references(() => users.id).notNull(),
      action: text("action").notNull(),
      resourceType: text("resource_type").notNull(),
      resourceId: text("resource_id"),
      details: text("details"),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    calendarEvents = sqliteTable("calendar_events", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      bookingId: text("booking_id").references(() => bookings.id).notNull(),
      title: text("title").notNull(),
      description: text("description"),
      startTime: text("start_time").notNull(),
      endTime: text("end_time").notNull(),
      location: text("location"),
      status: text("status").default("confirmed"),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
      updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    salesReports = sqliteTable("sales_reports", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      reportDate: text("report_date").notNull(),
      totalRevenue: real("total_revenue").notNull().default(0),
      foodSales: real("food_sales").notNull().default(0),
      screenSales: real("screen_sales").notNull().default(0),
      totalBookings: integer("total_bookings").notNull().default(0),
      totalGuests: integer("total_guests").notNull().default(0),
      avgBookingValue: real("avg_booking_value").notNull().default(0),
      createdBy: text("created_by").references(() => users.id),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    revenueGoals = sqliteTable("revenue_goals", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      month: text("month").notNull(),
      // YYYY-MM
      goalAmount: integer("goal_amount").notNull(),
      createdBy: text("created_by").references(() => users.id),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
      updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    dailyIncome = sqliteTable("daily_income", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      date: text("date").notNull(),
      // stored as YYYY-MM-DD
      numberOfShows: integer("number_of_shows").notNull(),
      cashReceived: real("cash_received").notNull().default(0),
      upiReceived: real("upi_received").notNull().default(0),
      otherPayments: real("other_payments").notNull().default(0),
      notes: text("notes"),
      // Aggregates that consider refunds (optional computed/denormalized fields)
      adjustedShows: integer("adjusted_shows"),
      adjustedRevenue: real("adjusted_revenue"),
      refundTotal: real("refund_total"),
      createdBy: text("created_by").references(() => users.id),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
      updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    customerTickets = sqliteTable("customer_tickets", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      bookingId: text("booking_id").references(() => bookings.id).notNull(),
      reason: text("reason").notNull(),
      notes: text("notes"),
      // Optional denormalized time slot for easier filtering without join
      timeSlot: text("time_slot"),
      status: text("status").default("open"),
      createdBy: text("created_by").references(() => users.id),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
      updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`),
      deletedAt: text("deleted_at")
    });
    reviews = sqliteTable("reviews", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      bookingId: text("booking_id").references(() => bookings.id).notNull(),
      phone: text("phone"),
      name: text("name"),
      token: text("token").notNull(),
      status: text("status").default("pending"),
      // pending | submitted | verified | expired
      requestedAt: text("requested_at").default(sql`(CURRENT_TIMESTAMP)`),
      submittedAt: text("submitted_at"),
      verifiedAt: text("verified_at"),
      verificationMethod: text("verification_method"),
      // 'gmaps' | 'manual'
      gmapsPlaceId: text("gmaps_place_id"),
      gmapsReviewId: text("gmaps_review_id"),
      note: text("note")
    });
    leadInfos = sqliteTable("lead_infos", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      date: text("date").notNull(),
      // YYYY-MM-DD
      shift: text("shift").notNull(),
      // 'morning' | 'evening'
      source: text("source").notNull(),
      // Instagram | Facebook | Website | GMaps | Others
      totalLeads: integer("total_leads").notNull().default(0),
      goodLeads: integer("good_leads").notNull().default(0),
      badLeads: integer("bad_leads").notNull().default(0),
      callsMade: integer("calls_made").notNull().default(0),
      description: text("description"),
      createdBy: text("created_by").references(() => users.id),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    insertLeadInfoSchema = createInsertSchema(leadInfos).omit({
      id: true,
      createdAt: true,
      createdBy: true
    }).extend({
      date: z.string().min(1),
      shift: z.enum(["morning", "evening"]),
      source: z.enum(["Instagram", "Facebook", "Website", "GMaps", "Others"]),
      totalLeads: z.coerce.number().min(0),
      goodLeads: z.coerce.number().min(0),
      badLeads: z.coerce.number().min(0),
      callsMade: z.coerce.number().min(0),
      description: z.string().optional()
    });
    feedbacks = sqliteTable("feedbacks", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      bookingId: text("booking_id").references(() => bookings.id).notNull(),
      // Denormalized helpers for filtering without heavy joins
      bookingDate: text("booking_date"),
      timeSlot: text("time_slot"),
      theatreName: text("theatre_name"),
      // Denormalized customer info to ensure display even if booking is missing
      customerName: text("customer_name"),
      phoneNumber: text("phone_number"),
      collected: integer("collected", { mode: "boolean" }).notNull().default(true),
      reason: text("reason"),
      createdBy: text("created_by").references(() => users.id),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
      updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    followUps = sqliteTable("follow_ups", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      bookingId: text("booking_id").references(() => bookings.id),
      customerName: text("customer_name"),
      phoneNumber: text("phone_number"),
      reason: text("reason"),
      type: text("type").default("feedback"),
      status: text("status").default("pending"),
      dueAt: text("due_at"),
      completedAt: text("completed_at"),
      notifiedOverdueAt: text("notified_overdue_at"),
      createdBy: text("created_by").references(() => users.id),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
      updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    configurations = sqliteTable("configurations", {
      key: text("key").primaryKey(),
      value: text("value").notNull(),
      updatedBy: text("updated_by").references(() => users.id),
      updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    loginTracker = sqliteTable("login_tracker", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
      ),
      userId: text("user_id").references(() => users.id).notNull(),
      email: text("email"),
      loginTime: text("login_time").notNull(),
      logoutTime: text("logout_time"),
      sessionDurationSec: integer("session_duration_sec"),
      deviceType: text("device_type"),
      userAgent: text("user_agent"),
      ipAddress: text("ip_address"),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    refundRequests = sqliteTable("refund_requests", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)) )`
      ),
      bookingId: text("booking_id").references(() => bookings.id).notNull(),
      amount: real("amount").notNull().default(0),
      reason: text("reason").notNull(),
      status: text("status").notNull().default("pending"),
      // pending | approved | rejected
      requestedBy: text("requested_by").references(() => users.id).notNull(),
      approvedBy: text("approved_by").references(() => users.id),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
      updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    googleTokens = sqliteTable("google_tokens", {
      id: text("id").primaryKey().default(
        sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)) )`
      ),
      access_token: text("access_token"),
      refresh_token: text("refresh_token"),
      expiry_date: integer("expiry_date"),
      token_type: text("token_type").default("Bearer"),
      scope: text("scope"),
      createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
      updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`)
    });
    insertBookingSchema = createInsertSchema(bookings).omit({
      id: true,
      createdBy: true,
      createdAt: true,
      updatedAt: true,
      repeatCount: true,
      // Refund fields are server-managed
      refundStatus: true,
      refundAmount: true,
      refundReason: true,
      refundedAt: true,
      refundRequestedBy: true,
      refundApprovedBy: true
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
      visitedDescription: z.string().optional()
    });
    insertExpenseSchema = createInsertSchema(expenses).omit({
      id: true,
      createdBy: true,
      createdAt: true
    }).extend({
      amount: z.coerce.number().min(0),
      creatorName: z.string().optional(),
      paidCash: z.coerce.number().optional(),
      paidUpi: z.coerce.number().optional(),
      paidVia: z.enum(["cash", "upi", "both"]).optional()
    });
    insertAdSpendSchema = createInsertSchema(adSpends).omit({
      id: true,
      createdBy: true,
      createdAt: true
    }).extend({
      date: z.string().min(1),
      // YYYY-MM-DD
      platform: z.string().min(1).default("Meta Ads"),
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
      clicks: z.coerce.number().min(0).optional()
    });
    insertLeaveApplicationSchema = createInsertSchema(leaveApplications).omit({
      id: true,
      userId: true,
      // server injects from session
      status: true,
      reviewedBy: true,
      reviewedAt: true,
      createdAt: true
    }).extend({
      leaveType: z.string().min(1),
      partialDay: z.string().optional(),
      // Either ID or Name may be provided, but not mandatory now
      keysHolderId: z.string().optional(),
      keysHolderName: z.string().optional(),
      coverageById: z.string().optional(),
      coverageByName: z.string().optional(),
      attachDocumentUrl: z.string().url().optional(),
      // Removed comp-off and override requirements
      compOffUsed: z.boolean().optional(),
      overrideOneDayRule: z.boolean().optional(),
      overrideReason: z.string().optional()
    }).superRefine((data, ctx) => {
    });
    upsertUserSchema = createInsertSchema(users).pick({
      id: true,
      email: true,
      firstName: true,
      // ✅ fixed camelCase
      lastName: true,
      // ✅ fixed camelCase
      profileImageUrl: true,
      role: true
    });
    insertCalendarEventSchema = createInsertSchema(calendarEvents).omit({
      id: true,
      createdAt: true,
      updatedAt: true
    });
    insertSalesReportSchema = createInsertSchema(salesReports).omit({
      id: true,
      createdBy: true,
      createdAt: true
    });
    insertDailyIncomeSchema = createInsertSchema(dailyIncome).omit({
      id: true,
      createdBy: true,
      createdAt: true,
      updatedAt: true,
      adjustedShows: true,
      adjustedRevenue: true,
      refundTotal: true
    }).extend({
      date: z.string().min(1),
      // YYYY-MM-DD
      numberOfShows: z.coerce.number().min(1),
      cashReceived: z.coerce.number().min(0),
      upiReceived: z.coerce.number().min(0),
      otherPayments: z.coerce.number().min(0),
      notes: z.string().optional()
    });
    insertConfigurationSchema = createInsertSchema(configurations).omit({
      updatedAt: true
    });
    insertCustomerTicketSchema = createInsertSchema(customerTickets).omit({
      id: true,
      createdAt: true,
      updatedAt: true,
      deletedAt: true,
      createdBy: true
    });
    insertRevenueGoalSchema = createInsertSchema(revenueGoals).omit({
      id: true,
      createdBy: true,
      createdAt: true,
      updatedAt: true
    }).extend({
      month: z.string().regex(/^\d{4}-\d{2}$/, "Month must be in YYYY-MM format"),
      goalAmount: z.coerce.number().min(1, "Goal amount must be greater than 0")
    });
  }
});

// server/db.ts
var db_exports = {};
__export(db_exports, {
  db: () => db,
  execRaw: () => execRaw,
  initializeDatabase: () => initializeDatabase
});
import { drizzle } from "drizzle-orm/better-sqlite3";
import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import Database from "better-sqlite3";
import postgres from "postgres";
function execRaw(sqlRaw) {
  if (sqlite) {
    return sqlite.exec(sqlRaw);
  } else {
    console.warn("execRaw not supported in PostgreSQL mode");
    return null;
  }
}
function initializeDatabase() {
  if (process.env.DATABASE_URL && process.env.NODE_ENV === "production") {
    console.log("PostgreSQL detected - skipping SQLite-specific migrations");
    return;
  }
  if (!sqlite) {
    console.log("No SQLite instance available for initialization");
    return;
  }
  try {
    const info = sqlite.prepare(`PRAGMA table_info(expenses)`).all();
    const hasCreatorName = info.some((c) => c.name === "creator_name");
    if (!hasCreatorName) {
      sqlite.exec(`ALTER TABLE expenses ADD COLUMN creator_name TEXT`);
    }
    if (!info.some((c) => c.name === "paid_cash")) {
      sqlite.exec(`ALTER TABLE expenses ADD COLUMN paid_cash REAL`);
    }
    if (!info.some((c) => c.name === "paid_upi")) {
      sqlite.exec(`ALTER TABLE expenses ADD COLUMN paid_upi REAL`);
    }
    if (!info.some((c) => c.name === "paid_via")) {
      sqlite.exec(`ALTER TABLE expenses ADD COLUMN paid_via TEXT`);
    }
  } catch {
  }
  try {
    const uInfo = sqlite.prepare(`PRAGMA table_info(users)`).all();
    if (!uInfo.some((c) => c.name === "active")) {
      sqlite.exec(`ALTER TABLE users ADD COLUMN active INTEGER NOT NULL DEFAULT 1`);
    }
  } catch {
  }
  try {
    const bInfo = sqlite.prepare(`PRAGMA table_info(bookings)`).all();
    const addIfMissing = (col, ddl) => {
      if (!bInfo.some((c) => c.name === col)) sqlite.exec(`ALTER TABLE bookings ADD COLUMN ${ddl}`);
    };
    addIfMissing("refund_status", 'refund_status TEXT DEFAULT "none"');
    addIfMissing("refund_amount", "refund_amount REAL NOT NULL DEFAULT 0");
    addIfMissing("refund_reason", "refund_reason TEXT");
    addIfMissing("refunded_at", "refunded_at TEXT");
    addIfMissing("refund_requested_by", "refund_requested_by TEXT");
    addIfMissing("refund_approved_by", "refund_approved_by TEXT");
    addIfMissing("review_flag", "review_flag INTEGER NOT NULL DEFAULT 0");
  } catch {
  }
  try {
    const fInfo = sqlite.prepare(`PRAGMA table_info(feedbacks)`).all();
    if (!fInfo.some((c) => c.name === "customer_name")) sqlite.exec(`ALTER TABLE feedbacks ADD COLUMN customer_name TEXT`);
    if (!fInfo.some((c) => c.name === "phone_number")) sqlite.exec(`ALTER TABLE feedbacks ADD COLUMN phone_number TEXT`);
  } catch {
  }
  sqlite.exec(`
         CREATE TABLE IF NOT EXISTS users (
       id TEXT PRIMARY KEY,
       email TEXT UNIQUE NOT NULL,
       first_name TEXT,
       last_name TEXT,
       profile_image_url TEXT,
       password_hash TEXT,
       role TEXT DEFAULT 'user',
       created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
       updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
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
      created_by TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      -- Refund fields
      refund_status TEXT DEFAULT 'none',
      refund_amount REAL NOT NULL DEFAULT 0,
      refund_reason TEXT,
      refunded_at TEXT,
      refund_requested_by TEXT,
      refund_approved_by TEXT,
      review_flag INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (created_by) REFERENCES users(id),
      FOREIGN KEY (refund_requested_by) REFERENCES users(id),
      FOREIGN KEY (refund_approved_by) REFERENCES users(id)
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
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS leave_applications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      leave_type TEXT NOT NULL DEFAULT 'PTO',
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      partial_day TEXT,
      reason TEXT NOT NULL,
      keys_holder_id TEXT,
      keys_holder_name TEXT,
      coverage_by_id TEXT,
      coverage_by_name TEXT,
      attach_document_url TEXT,
      comp_off_used INTEGER DEFAULT 0,
      status TEXT DEFAULT 'pending',
      override_one_day_rule INTEGER DEFAULT 0,
      override_reason TEXT,
      reviewed_by TEXT,
      reviewed_at TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (keys_holder_id) REFERENCES users(id),
      FOREIGN KEY (coverage_by_id) REFERENCES users(id),
      FOREIGN KEY (reviewed_by) REFERENCES users(id)
    );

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

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT,
      type TEXT DEFAULT 'leave',
      is_read INTEGER NOT NULL DEFAULT 0,
      related_type TEXT,
      related_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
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
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      deleted_at DATETIME,
      FOREIGN KEY (booking_id) REFERENCES bookings(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    -- Reviews table
    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL,
      phone TEXT,
      name TEXT,
      token TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      requested_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      submitted_at DATETIME,
      verified_at DATETIME,
      verification_method TEXT,
      gmaps_place_id TEXT,
      gmaps_review_id TEXT,
      note TEXT,
      FOREIGN KEY (booking_id) REFERENCES bookings(id)
    );

    -- Lead Infos table
    CREATE TABLE IF NOT EXISTS lead_infos (
      id TEXT PRIMARY KEY DEFAULT (
        hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
        substr(hex(randomblob(2)),2) || '-' ||
        substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))
      ),
      date TEXT NOT NULL,
      shift TEXT NOT NULL,
      source TEXT NOT NULL,
      total_leads INTEGER NOT NULL DEFAULT 0,
      good_leads INTEGER NOT NULL DEFAULT 0,
      bad_leads INTEGER NOT NULL DEFAULT 0,
      calls_made INTEGER NOT NULL DEFAULT 0,
      description TEXT,
      created_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    -- Feedbacks table
    CREATE TABLE IF NOT EXISTS feedbacks (
      id TEXT PRIMARY KEY DEFAULT (
        hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
        substr(hex(randomblob(2)),2) || '-' ||
        substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))
      ),
      booking_id TEXT NOT NULL,
      booking_date TEXT,
      time_slot TEXT,
      theatre_name TEXT,
      customer_name TEXT,
      phone_number TEXT,
      collected INTEGER NOT NULL DEFAULT 1,
      reason TEXT,
      created_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (booking_id) REFERENCES bookings(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    -- Follow-ups table
    CREATE TABLE IF NOT EXISTS follow_ups (
      id TEXT PRIMARY KEY DEFAULT (
        hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
        substr(hex(randomblob(2)),2) || '-' ||
        substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))
      ),
      booking_id TEXT,
      customer_name TEXT,
      phone_number TEXT,
      reason TEXT,
      type TEXT DEFAULT 'feedback',
      status TEXT DEFAULT 'pending',
      due_at TEXT,
      completed_at TEXT,
      notified_overdue_at TEXT,
      created_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (booking_id) REFERENCES bookings(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    -- Refund requests table
    CREATE TABLE IF NOT EXISTS refund_requests (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL,
      amount REAL NOT NULL DEFAULT 0,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      requested_by TEXT NOT NULL,
      approved_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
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
       created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
       FOREIGN KEY (user_id) REFERENCES users(id)
     );

    CREATE TABLE IF NOT EXISTS sessions (
      sid TEXT PRIMARY KEY,
      sess TEXT NOT NULL,
      expire DATETIME NOT NULL
    );

    -- Login tracker table
    CREATE TABLE IF NOT EXISTS login_tracker (
      id TEXT PRIMARY KEY DEFAULT (
        hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
        substr(hex(randomblob(2)),2) || '-' ||
        substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))
      ),
      user_id TEXT NOT NULL,
      email TEXT,
      login_time TEXT NOT NULL,
      logout_time TEXT,
      session_duration_sec INTEGER,
      device_type TEXT,
      user_agent TEXT,
      ip_address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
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
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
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
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    -- Revenue goals (monthly)
    CREATE TABLE IF NOT EXISTS revenue_goals (
      id TEXT PRIMARY KEY DEFAULT (
        hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
        substr(hex(randomblob(2)),2) || '-' ||
        substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))
      ),
      month TEXT NOT NULL,
      goal_amount INTEGER NOT NULL,
      created_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS configurations (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_by TEXT,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS ad_spends (
      id TEXT PRIMARY KEY DEFAULT (hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))),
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
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS daily_income (
      id TEXT PRIMARY KEY DEFAULT (
        hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
        substr(hex(randomblob(2)),2) || '-' ||
        substr('89ab',abs(random()) % 4 + 1, 1) ||
        substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))
      ),
      date TEXT NOT NULL,
      number_of_shows INTEGER NOT NULL,
      cash_received REAL NOT NULL DEFAULT 0,
      upi_received REAL NOT NULL DEFAULT 0,
      other_payments REAL NOT NULL DEFAULT 0,
      notes TEXT,
      created_by TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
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
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    -- Google tokens for OAuth integration
    CREATE TABLE IF NOT EXISTS google_tokens (
      id TEXT PRIMARY KEY DEFAULT (
        hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
        substr(hex(randomblob(2)),2) || '-' ||
        substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))
      ),
      access_token TEXT,
      refresh_token TEXT,
      expiry_date INTEGER,
      token_type TEXT DEFAULT 'Bearer',
      scope TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
  try {
    const dInfo = sqlite.prepare(`PRAGMA table_info(daily_income)`).all();
    const addIfMissing = (col, ddl) => {
      if (!dInfo.some((c) => c.name === col)) sqlite.exec(`ALTER TABLE daily_income ADD COLUMN ${ddl}`);
    };
    addIfMissing("adjusted_shows", "adjusted_shows INTEGER");
    addIfMissing("adjusted_revenue", "adjusted_revenue REAL");
    addIfMissing("refund_total", "refund_total REAL");
  } catch {
  }
  try {
    const info = sqlite.prepare(`PRAGMA table_info(customer_tickets)`).all();
    const hasBookingId = info.some((c) => c.name === "booking_id");
    const hasReason = info.some((c) => c.name === "reason");
    const hasNotes = info.some((c) => c.name === "notes");
    const hasDeletedAt = info.some((c) => c.name === "deleted_at");
    const hasTimeSlot = info.some((c) => c.name === "time_slot");
    if (!hasBookingId) sqlite.exec(`ALTER TABLE customer_tickets ADD COLUMN booking_id TEXT`);
    if (!hasReason) sqlite.exec(`ALTER TABLE customer_tickets ADD COLUMN reason TEXT`);
    if (!hasNotes) sqlite.exec(`ALTER TABLE customer_tickets ADD COLUMN notes TEXT`);
    if (!hasDeletedAt) sqlite.exec(`ALTER TABLE customer_tickets ADD COLUMN deleted_at DATETIME`);
    if (!hasTimeSlot) sqlite.exec(`ALTER TABLE customer_tickets ADD COLUMN time_slot TEXT`);
  } catch {
  }
  try {
    const leaveInfo = sqlite.prepare(`PRAGMA table_info(leave_applications)`).all();
    const hasUserId = leaveInfo.some((c) => c.name === "user_id");
    const addIfMissing = (col, ddl) => {
      if (!leaveInfo.some((c) => c.name === col)) sqlite.exec(`ALTER TABLE leave_applications ADD COLUMN ${ddl}`);
    };
    if (!hasUserId) {
      sqlite.exec(`ALTER TABLE leave_applications ADD COLUMN user_id TEXT`);
    }
    addIfMissing("partial_day", "partial_day TEXT");
    addIfMissing("keys_holder_id", "keys_holder_id TEXT");
    addIfMissing("keys_holder_name", "keys_holder_name TEXT");
    addIfMissing("coverage_by_id", "coverage_by_id TEXT");
    addIfMissing("coverage_by_name", "coverage_by_name TEXT");
    addIfMissing("attach_document_url", "attach_document_url TEXT");
    addIfMissing("comp_off_used", "comp_off_used INTEGER DEFAULT 0");
    addIfMissing("override_one_day_rule", "override_one_day_rule INTEGER DEFAULT 0");
    addIfMissing("override_reason", "override_reason TEXT");
    addIfMissing("reviewed_by", "reviewed_by TEXT");
    addIfMissing("reviewed_at", "reviewed_at TEXT");
  } catch {
  }
  try {
    const info = sqlite.prepare(`PRAGMA table_info(leave_applications)`).all();
    const hasEmployeeName = info.some((c) => c.name === "employee_name");
    const needsRebuild = hasEmployeeName;
    if (needsRebuild) {
      sqlite.exec("BEGIN");
      sqlite.exec(`
        CREATE TABLE IF NOT EXISTS leave_applications_new (
          id TEXT PRIMARY KEY,
          user_id TEXT,
          leave_type TEXT NOT NULL DEFAULT 'PTO',
          start_date TEXT NOT NULL,
          end_date TEXT NOT NULL,
          partial_day TEXT,
          reason TEXT NOT NULL,
          keys_holder_id TEXT,
          keys_holder_name TEXT,
          coverage_by_id TEXT,
          coverage_by_name TEXT,
          attach_document_url TEXT,
          comp_off_used INTEGER DEFAULT 0,
          status TEXT DEFAULT 'pending',
          override_one_day_rule INTEGER DEFAULT 0,
          override_reason TEXT,
          reviewed_by TEXT,
          reviewed_at TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id),
          FOREIGN KEY (keys_holder_id) REFERENCES users(id),
          FOREIGN KEY (coverage_by_id) REFERENCES users(id),
          FOREIGN KEY (reviewed_by) REFERENCES users(id)
        );
      `);
      const existing = new Set(info.map((c) => c.name));
      const colsToCopy = [
        "id",
        existing.has("user_id") ? "user_id" : "NULL AS user_id",
        existing.has("leave_type") ? "leave_type" : "'PTO' AS leave_type",
        existing.has("start_date") ? "start_date" : "'' AS start_date",
        existing.has("end_date") ? "end_date" : "'' AS end_date",
        existing.has("partial_day") ? "partial_day" : "NULL AS partial_day",
        existing.has("reason") ? "reason" : "'' AS reason",
        existing.has("keys_holder_id") ? "keys_holder_id" : "NULL AS keys_holder_id",
        existing.has("keys_holder_name") ? "keys_holder_name" : "NULL AS keys_holder_name",
        existing.has("coverage_by_id") ? "coverage_by_id" : "NULL AS coverage_by_id",
        existing.has("coverage_by_name") ? "coverage_by_name" : "NULL AS coverage_by_name",
        existing.has("attach_document_url") ? "attach_document_url" : "NULL AS attach_document_url",
        existing.has("comp_off_used") ? "comp_off_used" : "0 AS comp_off_used",
        existing.has("status") ? "status" : "'pending' AS status",
        existing.has("override_one_day_rule") ? "override_one_day_rule" : "0 AS override_one_day_rule",
        existing.has("override_reason") ? "override_reason" : "NULL AS override_reason",
        existing.has("reviewed_by") ? "reviewed_by" : "NULL AS reviewed_by",
        existing.has("reviewed_at") ? "reviewed_at" : "NULL AS reviewed_at",
        existing.has("created_at") ? "created_at" : "CURRENT_TIMESTAMP AS created_at"
      ];
      const selectCols = colsToCopy.join(", ");
      const insertCols = colsToCopy.map((c) => c.replace(/\sAS\s.*$/i, "")).join(", ");
      sqlite.exec(`INSERT INTO leave_applications_new (${insertCols}) SELECT ${selectCols} FROM leave_applications;`);
      sqlite.exec(`DROP TABLE leave_applications;`);
      sqlite.exec(`ALTER TABLE leave_applications_new RENAME TO leave_applications;`);
      sqlite.exec("COMMIT");
      console.log("Normalized leave_applications table (removed legacy columns).");
    }
  } catch (e) {
    try {
      sqlite.exec("ROLLBACK");
    } catch {
    }
    console.log("Note: could not normalize leave_applications table:", e);
  }
  try {
    sqlite.exec(`CREATE TABLE IF NOT EXISTS leave_types (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      default_annual INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1
    )`);
  } catch {
  }
  try {
    sqlite.exec(`CREATE TABLE IF NOT EXISTS leave_balances (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      leave_type_code TEXT NOT NULL,
      year INTEGER NOT NULL,
      allocated REAL NOT NULL DEFAULT 0,
      used REAL NOT NULL DEFAULT 0,
      carried_over REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )`);
  } catch {
  }
  try {
    sqlite.exec(`CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT,
      type TEXT DEFAULT 'leave',
      is_read INTEGER NOT NULL DEFAULT 0,
      related_type TEXT,
      related_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )`);
  } catch {
  }
  try {
    const info = sqlite.prepare(`PRAGMA table_info(customer_tickets)`).all();
    const hasCustomerName = info.some((c) => c.name === "customer_name");
    const hasIssue = info.some((c) => c.name === "issue");
    const hasPriority = info.some((c) => c.name === "priority");
    const needsRebuild = hasCustomerName || hasIssue || hasPriority;
    if (needsRebuild) {
      sqlite.exec("BEGIN");
      sqlite.exec(`
        CREATE TABLE IF NOT EXISTS customer_tickets_new (
          id TEXT PRIMARY KEY,
          booking_id TEXT NOT NULL,
          reason TEXT NOT NULL,
          notes TEXT,
          time_slot TEXT,
          status TEXT DEFAULT 'open',
          created_by TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          deleted_at DATETIME,
          FOREIGN KEY (booking_id) REFERENCES bookings(id),
          FOREIGN KEY (created_by) REFERENCES users(id)
        );
      `);
      const existing = new Set(info.map((c) => c.name));
      const colsToCopy = [
        "id",
        existing.has("booking_id") ? "booking_id" : "'' AS booking_id",
        existing.has("reason") ? "reason" : "'' AS reason",
        existing.has("notes") ? "notes" : "NULL AS notes",
        existing.has("time_slot") ? "time_slot" : "NULL AS time_slot",
        existing.has("status") ? "status" : "'open' AS status",
        existing.has("created_by") ? "created_by" : "NULL AS created_by",
        existing.has("created_at") ? "created_at" : "CURRENT_TIMESTAMP AS created_at",
        existing.has("updated_at") ? "updated_at" : "CURRENT_TIMESTAMP AS updated_at",
        existing.has("deleted_at") ? "deleted_at" : "NULL AS deleted_at"
      ];
      const selectCols = colsToCopy.join(", ");
      const insertCols = colsToCopy.map((c) => c.replace(/\sAS\s.*$/i, "")).join(", ");
      sqlite.exec(`INSERT INTO customer_tickets_new (${insertCols}) SELECT ${selectCols} FROM customer_tickets;`);
      sqlite.exec(`DROP TABLE customer_tickets;`);
      sqlite.exec(`ALTER TABLE customer_tickets_new RENAME TO customer_tickets;`);
      sqlite.exec("COMMIT");
      console.log("Normalized customer_tickets table (dropped legacy columns).");
    }
  } catch (e) {
    try {
      sqlite.exec("ROLLBACK");
    } catch {
    }
    console.log("Note: could not normalize customer_tickets table:", e);
  }
}
var db, sqlite;
var init_db = __esm({
  "server/db.ts"() {
    "use strict";
    init_schema();
    sqlite = null;
    if (process.env.DATABASE_URL && process.env.NODE_ENV === "production") {
      const client = postgres(process.env.DATABASE_URL);
      db = drizzlePg(client, { schema: schema_exports });
      console.log("Using PostgreSQL database for production");
    } else {
      sqlite = new Database("rosae.db");
      db = drizzle(sqlite, { schema: schema_exports });
      console.log("Using SQLite database for development");
    }
  }
});

// server/storage.ts
var storage_exports = {};
__export(storage_exports, {
  storage: () => storage
});
import { sql as sql2, eq, desc, and, like, gte, lte, inArray, asc } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
var storage;
var init_storage = __esm({
  "server/storage.ts"() {
    "use strict";
    init_schema();
    init_db();
    init_schema();
    storage = {
      // User operations
      async findUserByEmail(email) {
        return db.query.users.findFirst({
          where: eq(users.email, email)
        });
      },
      async getUserByEmail(email) {
        return db.query.users.findFirst({
          where: eq(users.email, email)
        });
      },
      async getUser(id) {
        return db.query.users.findFirst({
          where: eq(users.id, id)
        });
      },
      async listUsers(params) {
        const page = params.page ?? 1;
        const pageSize = params.pageSize ?? 20;
        const offset = (page - 1) * pageSize;
        const filters = [];
        if (params.email) filters.push(like(users.email, `%${params.email}%`));
        if (params.role) filters.push(eq(users.role, params.role));
        if (typeof params.active === "boolean") filters.push(eq(users.active, params.active));
        const whereClause = filters.length ? and(...filters) : void 0;
        const rows = await db.query.users.findMany({ where: whereClause, orderBy: [asc(users.firstName)], limit: pageSize, offset });
        const count = await db.select({ count: sql2`COUNT(*)` }).from(users).where(whereClause);
        const total = Number(count?.[0]?.count || 0);
        return { rows, pagination: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
      },
      async createUser(userData) {
        const passwordHash = await bcrypt.hash(userData.password, 10);
        const user = {
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          passwordHash,
          role: userData.role || "employee",
          active: true
        };
        const result = await db.insert(users).values(user).returning();
        return result[0];
      },
      async upsertUser(userData) {
        const existingUser = await this.getUser(userData.id);
        if (existingUser) {
          const result = await db.update(users).set(userData).where(eq(users.id, userData.id)).returning();
          return result[0];
        } else {
          const result = await db.insert(users).values(userData).returning();
          return result[0];
        }
      },
      async updateUser(userId, update) {
        const res = await db.update(users).set({ ...update, updatedAt: sql2`(CURRENT_TIMESTAMP)` }).where(eq(users.id, userId)).returning();
        return res[0];
      },
      async updateUserRole(userId, role) {
        const result = await db.update(users).set({ role }).where(eq(users.id, userId)).returning();
        return result[0];
      },
      async deactivateUser(userId) {
        await db.update(users).set({ active: false, updatedAt: sql2`(CURRENT_TIMESTAMP)` }).where(eq(users.id, userId));
      },
      // List all users (used by webhook and admin pages)
      async getAllUsers() {
        return db.query.users.findMany({ orderBy: [asc(users.firstName)] });
      },
      // Booking operations
      async createBooking(bookingData) {
        const result = await db.insert(bookings).values(bookingData).returning();
        return result[0];
      },
      // Refund workflow
      async createRefundRequest({ bookingId, amount, reason, requestedBy }) {
        const reqRow = (await db.insert(refundRequests).values({ bookingId, amount, reason, status: "pending", requestedBy }).returning())[0];
        await db.update(bookings).set({ refundStatus: "pending", refundAmount: amount, refundReason: reason, refundRequestedBy: requestedBy, updatedAt: sql2`(CURRENT_TIMESTAMP)` }).where(eq(bookings.id, bookingId));
        return reqRow;
      },
      async listRefundRequests({ status } = {}) {
        if (status) {
          return db.query.refundRequests.findMany({ where: eq(refundRequests.status, status), orderBy: [desc(refundRequests.createdAt)] });
        }
        return db.query.refundRequests.findMany({ orderBy: [desc(refundRequests.createdAt)] });
      },
      async approveRefundRequest(id, approverId) {
        const reqRow = await db.query.refundRequests.findFirst({ where: eq(refundRequests.id, id) });
        if (!reqRow) return null;
        const updatedReq = (await db.update(refundRequests).set({ status: "approved", approvedBy: approverId, updatedAt: sql2`(CURRENT_TIMESTAMP)` }).where(eq(refundRequests.id, id)).returning())[0];
        await db.update(bookings).set({ refundStatus: "approved", refundAmount: reqRow.amount, refundReason: reqRow.reason, refundedAt: (/* @__PURE__ */ new Date()).toISOString(), refundApprovedBy: approverId, updatedAt: sql2`(CURRENT_TIMESTAMP)` }).where(eq(bookings.id, reqRow.bookingId));
        return updatedReq;
      },
      async rejectRefundRequest(id, approverId) {
        const reqRow = await db.query.refundRequests.findFirst({ where: eq(refundRequests.id, id) });
        if (!reqRow) return null;
        const updatedReq = (await db.update(refundRequests).set({ status: "rejected", approvedBy: approverId, updatedAt: sql2`(CURRENT_TIMESTAMP)` }).where(eq(refundRequests.id, id)).returning())[0];
        await db.update(bookings).set({ refundStatus: "rejected", refundAmount: 0, refundedAt: null, refundApprovedBy: approverId, updatedAt: sql2`(CURRENT_TIMESTAMP)` }).where(eq(bookings.id, reqRow.bookingId));
        return updatedReq;
      },
      async getBookingsByPhoneNumber(phoneNumber) {
        const pattern = `%${phoneNumber}%`;
        return db.query.bookings.findMany({
          where: like(bookings.phoneNumber, pattern),
          orderBy: (bookings2, { desc: desc2 }) => [desc2(bookings2.createdAt)]
        });
      },
      async getBookingById(bookingId) {
        return db.query.bookings.findFirst({
          where: eq(bookings.id, bookingId)
        });
      },
      // Reviews operations
      async createReviewRequest({ bookingId, name, phone }) {
        const token = randomUUID();
        const row = (await db.insert(reviews).values({ bookingId, name, phone, token, status: "pending" }).returning())[0];
        return row;
      },
      // Follow-ups operations
      async listFollowUps(params = {}) {
        const parts = [];
        if (params.type) parts.push(eq(followUps.type, params.type));
        if (params.status) parts.push(eq(followUps.status, params.status));
        const whereClause = parts.length ? and(...parts) : void 0;
        return db.query.followUps.findMany({ where: whereClause, orderBy: [desc(followUps.createdAt)] });
      },
      async createFollowUp(data) {
        const resolvedType = data.type || data.category || "feedback";
        const row = (await db.insert(followUps).values({
          bookingId: data.bookingId || null,
          customerName: data.customerName,
          phoneNumber: data.phoneNumber,
          reason: data.note,
          type: resolvedType,
          status: "pending",
          dueAt: data.followUpDate,
          createdBy: data.createdBy || null
        }).returning())[0];
        return row;
      },
      async markFollowUpCompleted(id) {
        const row = (await db.update(followUps).set({ status: "completed", completedAt: (/* @__PURE__ */ new Date()).toISOString(), updatedAt: sql2`(CURRENT_TIMESTAMP)` }).where(eq(followUps.id, id)).returning())[0];
        return row;
      },
      async cancelFollowUp(id) {
        const row = (await db.update(followUps).set({ status: "cancelled", updatedAt: sql2`(CURRENT_TIMESTAMP)` }).where(eq(followUps.id, id)).returning())[0];
        return row;
      },
      async deleteFollowUp(id) {
        await db.delete(followUps).where(eq(followUps.id, id));
        return { ok: true };
      },
      async getReviewByToken(token) {
        const raw = String(token || "");
        const cleaned = raw.trim().replace(/^['\"]|['\"]$/g, "");
        const exact = await db.query.reviews.findFirst({ where: eq(reviews.token, cleaned) });
        if (exact) return exact;
        const lower = cleaned.toLowerCase();
        const row = await db.query.reviews.findFirst({
          where: sql2`lower(${reviews.token}) = ${lower}`
        });
        return row || null;
      },
      async markReviewSubmitted(token, extras) {
        const now = (/* @__PURE__ */ new Date()).toISOString();
        const update = { status: "submitted", submittedAt: now };
        if (extras?.note) update.note = extras.note;
        const res = await db.update(reviews).set(update).where(eq(reviews.token, token)).returning();
        return res[0];
      },
      async verifyReviewByGmaps({ id, method, gmapsPlaceId, gmapsReviewId }) {
        const now = (/* @__PURE__ */ new Date()).toISOString();
        const res = await db.update(reviews).set({ status: "verified", verifiedAt: now, verificationMethod: method, gmapsPlaceId, gmapsReviewId }).where(eq(reviews.id, id)).returning();
        return res[0];
      },
      async listReviewsByBooking(bookingId) {
        return db.query.reviews.findMany({ where: eq(reviews.bookingId, bookingId), orderBy: [desc(reviews.requestedAt)] });
      },
      // Admin: clear all data except users and configurations
      async clearAllDataExceptUsersAndConfig() {
        execRaw("PRAGMA foreign_keys = OFF;");
        const targets = [
          { name: "reviews", sql: "DELETE FROM reviews;" },
          { name: "refund_requests", sql: "DELETE FROM refund_requests;" },
          { name: "customer_tickets", sql: "DELETE FROM customer_tickets;" },
          { name: "feedbacks", sql: "DELETE FROM feedbacks;" },
          { name: "follow_ups", sql: "DELETE FROM follow_ups;" },
          { name: "calendar_events", sql: "DELETE FROM calendar_events;" },
          { name: "sales_reports", sql: "DELETE FROM sales_reports;" },
          { name: "daily_income", sql: "DELETE FROM daily_income;" },
          { name: "expenses", sql: "DELETE FROM expenses;" },
          { name: "ad_spends", sql: "DELETE FROM ad_spends;" },
          { name: "lead_infos", sql: "DELETE FROM lead_infos;" },
          { name: "revenue_goals", sql: "DELETE FROM revenue_goals;" },
          { name: "notifications", sql: "DELETE FROM notifications;" },
          { name: "login_tracker", sql: "DELETE FROM login_tracker;" },
          { name: "leave_balances", sql: "DELETE FROM leave_balances;" },
          { name: "leave_applications", sql: "DELETE FROM leave_applications;" },
          { name: "leave_types", sql: "DELETE FROM leave_types;" },
          { name: "activity_logs", sql: "DELETE FROM activity_logs;" },
          { name: "bookings", sql: "DELETE FROM bookings;" },
          { name: "sessions", sql: "DELETE FROM sessions;" }
        ];
        const results = {};
        for (const t of targets) {
          try {
            execRaw(t.sql);
            results[t.name] = "ok";
          } catch (e) {
            results[t.name] = e?.message || "error";
          }
        }
        execRaw("PRAGMA foreign_keys = ON;");
        return { ok: true, results };
      },
      // Find a specific booking by phone number + date + time slot
      async getBookingByPhoneDateAndSlot(phoneNumber, bookingDate, timeSlot) {
        const pn = phoneNumber.trim();
        const dt = bookingDate.trim();
        const slot = timeSlot.trim();
        const exact = await db.query.bookings.findFirst({
          where: (bookings2, { and: and2, eq: eq2 }) => and2(
            eq2(bookings2.phoneNumber, pn),
            eq2(bookings2.bookingDate, dt),
            eq2(bookings2.timeSlot, slot)
          ),
          orderBy: [desc(bookings.createdAt)]
        });
        if (exact) return exact;
        const rows = await db.query.bookings.findMany({
          where: (bookings2, { and: and2, eq: eq2 }) => and2(
            eq2(bookings2.phoneNumber, pn),
            eq2(bookings2.bookingDate, dt)
          ),
          orderBy: (bookings2, { desc: desc2 }) => [desc2(bookings2.createdAt)]
        });
        const norm = (s) => s.replace(/\s+/g, "").toLowerCase();
        return rows.find((r) => norm(r.timeSlot) === norm(slot));
      },
      async updateBooking(bookingId, updateData) {
        const result = await db.update(bookings).set(updateData).where(eq(bookings.id, bookingId)).returning();
        return result[0];
      },
      // Daily Income operations
      async listDailyIncome(filters) {
        const whereParts = [];
        if (filters?.startDate) whereParts.push(gte(dailyIncome.date, filters.startDate));
        if (filters?.endDate) whereParts.push(lte(dailyIncome.date, filters.endDate));
        const whereClause = whereParts.length ? and(...whereParts) : void 0;
        const rows = await db.query.dailyIncome.findMany({ where: whereClause, orderBy: [desc(dailyIncome.date)] });
        if (!rows.length) return rows;
        const dates = Array.from(new Set(rows.map((r) => r.date)));
        const bookingsForDates = await db.query.bookings.findMany({
          where: inArray(bookings.bookingDate, dates)
        });
        const refundBreakdown = /* @__PURE__ */ new Map();
        for (const b of bookingsForDates) {
          const date = b.bookingDate;
          const isApprovedRefund = b.refundStatus === "approved";
          const refundAmt = isApprovedRefund ? Math.max(0, Number(b.refundAmount || 0)) : 0;
          if (refundAmt <= 0) continue;
          const paidCash = Number(b.cashAmount || 0);
          const paidUpi = Number(b.upiAmount || 0);
          const paidTotal = paidCash + paidUpi;
          const totalAmount = Number(b.totalAmount || paidTotal || 0);
          const cashShare = paidTotal > 0 ? refundAmt * (paidCash / paidTotal) : 0;
          const upiShare = Math.max(0, refundAmt - cashShare);
          const fullRefunded = totalAmount > 0 ? refundAmt >= totalAmount - 0.01 : refundAmt >= paidTotal - 0.01;
          const curr = refundBreakdown.get(date) || { total: 0, cash: 0, upi: 0, refundedShows: 0 };
          curr.total += refundAmt;
          curr.cash += cashShare;
          curr.upi += upiShare;
          if (fullRefunded) curr.refundedShows += 1;
          refundBreakdown.set(date, curr);
        }
        const enriched = rows.map((r) => {
          const cash = Number(r.cashReceived || 0);
          const upi = Number(r.upiReceived || 0);
          const other = Number(r.otherPayments || 0);
          const breakdown = refundBreakdown.get(r.date) || { total: 0, cash: 0, upi: 0, refundedShows: 0 };
          const adjustedCashReceived = Math.max(0, cash - breakdown.cash);
          const adjustedUpiReceived = Math.max(0, upi - breakdown.upi);
          const adjustedShows = Math.max(0, Number(r.numberOfShows || 0) - breakdown.refundedShows);
          const adjustedRevenue = Math.max(0, adjustedCashReceived + adjustedUpiReceived + other);
          return {
            ...r,
            refundTotal: breakdown.total,
            adjustedRevenue,
            adjustedShows,
            adjustedCashReceived,
            adjustedUpiReceived
          };
        });
        return enriched;
      },
      async createDailyIncome(data) {
        const res = await db.insert(dailyIncome).values(data).returning();
        return res[0];
      },
      async updateDailyIncome(id, data) {
        const res = await db.update(dailyIncome).set(data).where(eq(dailyIncome.id, id)).returning();
        return res[0];
      },
      async deleteDailyIncome(id) {
        await db.delete(dailyIncome).where(eq(dailyIncome.id, id));
        return true;
      },
      async getDailyIncomeByDate(date) {
        return db.query.dailyIncome.findFirst({ where: eq(dailyIncome.date, date) });
      },
      async syncDailyIncomeFromBookings(opts) {
        const whereParts = [];
        if (opts?.startDate) whereParts.push(gte(bookings.bookingDate, opts.startDate));
        if (opts?.endDate) whereParts.push(lte(bookings.bookingDate, opts.endDate));
        const whereClause = whereParts.length ? and(...whereParts) : void 0;
        const all = await db.query.bookings.findMany({ where: whereClause });
        if (!all.length) return { updated: 0 };
        const byDate = /* @__PURE__ */ new Map();
        for (const b of all) {
          const d = b.bookingDate;
          const curr = byDate.get(d) || { cash: 0, upi: 0, shows: 0, refund: 0 };
          curr.cash += Number(b.cashAmount || 0);
          curr.upi += Number(b.upiAmount || 0);
          curr.shows += 1;
          if (b.refundStatus === "approved") curr.refund += Math.max(0, Number(b.refundAmount || 0));
          byDate.set(d, curr);
        }
        let updated = 0;
        for (const [date, agg] of byDate) {
          const gross = agg.cash + agg.upi;
          const adjustedRevenue = Math.max(0, gross - agg.refund);
          const existing = await this.getDailyIncomeByDate(date);
          if (existing) {
            if ((opts?.mode || "overwrite") === "overwrite") {
              await this.updateDailyIncome(existing.id, {
                date,
                numberOfShows: agg.shows,
                cashReceived: agg.cash,
                upiReceived: agg.upi,
                otherPayments: existing.otherPayments || 0,
                adjustedShows: agg.shows,
                adjustedRevenue,
                refundTotal: agg.refund
              });
              updated++;
            }
          } else {
            await this.createDailyIncome({
              date,
              numberOfShows: agg.shows,
              cashReceived: agg.cash,
              upiReceived: agg.upi,
              otherPayments: 0,
              adjustedShows: agg.shows,
              adjustedRevenue,
              refundTotal: agg.refund
            });
            updated++;
          }
        }
        return { updated };
      },
      async deleteBooking(bookingId) {
        try {
          await db.delete(feedbacks).where(eq(feedbacks.bookingId, bookingId));
        } catch {
        }
        try {
          await db.delete(customerTickets).where(eq(customerTickets.bookingId, bookingId));
        } catch {
        }
        try {
          await db.delete(followUps).where(eq(followUps.bookingId, bookingId));
        } catch {
        }
        try {
          await db.delete(calendarEvents).where(eq(calendarEvents.bookingId, bookingId));
        } catch {
        }
        await db.delete(bookings).where(eq(bookings.id, bookingId));
      },
      async getBookingsByDateRange(startDate, endDate) {
        return db.query.bookings.findMany({
          where: (bookings2, { and: and2, gte: gte2, lte: lte2 }) => and2(
            gte2(bookings2.bookingDate, startDate),
            lte2(bookings2.bookingDate, endDate)
          ),
          orderBy: [desc(bookings.createdAt)]
        });
      },
      async createBooking(data) {
        const res = await db.insert(bookings).values({
          theatreName: data.theatreName,
          timeSlot: data.timeSlot,
          guests: Number(data.guests || 0),
          customerName: data.customerName,
          phoneNumber: data.phoneNumber || null,
          totalAmount: Number(data.totalAmount || 0),
          cashAmount: Number(data.cashAmount || 0),
          upiAmount: Number(data.upiAmount || 0),
          snacksAmount: Number(data.snacksAmount || 0),
          snacksCash: Number(data.snacksCash || 0),
          snacksUpi: Number(data.snacksUpi || 0),
          bookingDate: data.bookingDate,
          isEighteenPlus: data.isEighteenPlus !== false,
          visited: data.visited !== false,
          repeatCount: Number(data.repeatCount || 0),
          createdBy: data.createdBy || null
        }).returning();
        return res[0];
      },
      async upsertBooking(data) {
        if (data.phoneNumber && data.bookingDate && data.timeSlot) {
          const existing = await this.getBookingByPhoneDateAndSlot(
            data.phoneNumber,
            data.bookingDate,
            data.timeSlot
          );
          if (existing) {
            const updateData = {
              theatreName: data.theatreName,
              guests: Number(data.guests || existing.guests || 0),
              customerName: data.customerName || existing.customerName,
              totalAmount: Number(data.totalAmount || 0),
              cashAmount: Number(data.cashAmount || 0),
              upiAmount: Number(data.upiAmount || 0),
              snacksAmount: Number(data.snacksAmount || 0),
              snacksCash: Number(data.snacksCash || 0),
              snacksUpi: Number(data.snacksUpi || 0),
              isEighteenPlus: data.isEighteenPlus !== void 0 ? data.isEighteenPlus : existing.isEighteenPlus,
              visited: data.visited !== void 0 ? data.visited : existing.visited,
              repeatCount: Number(data.repeatCount || existing.repeatCount || 0),
              updatedAt: (/* @__PURE__ */ new Date()).toISOString()
            };
            const result2 = await db.update(bookings).set(updateData).where(eq(bookings.id, existing.id)).returning();
            return { booking: result2[0], action: "updated" };
          }
        }
        const result = await this.createBooking(data);
        return { booking: result, action: "created" };
      },
      async getAllBookings(page = 1, pageSize = 10, filters) {
        const offset = (page - 1) * pageSize;
        const whereConditions = [];
        if (filters?.dateFilter) {
          const filterDate = filters.dateFilter;
          whereConditions.push(sql2`DATE(${bookings.createdAt}) = ${filterDate}`);
        }
        if (filters?.phoneFilter) {
          whereConditions.push(like(bookings.phoneNumber, `%${filters.phoneFilter}%`));
        }
        if (filters?.bookingDateFilter) {
          whereConditions.push(eq(bookings.bookingDate, filters.bookingDateFilter));
        }
        if (filters?.repeatCountFilter) {
          whereConditions.push(eq(bookings.repeatCount, Number(filters.repeatCountFilter)));
        }
        const whereClause = whereConditions.length > 0 ? and(...whereConditions) : void 0;
        const rows = await db.select({
          b: bookings,
          creatorEmail: users.email,
          creatorFirstName: users.firstName,
          creatorLastName: users.lastName
        }).from(bookings).leftJoin(users, eq(bookings.createdBy, users.id)).where(whereClause).orderBy(desc(bookings.createdAt)).limit(pageSize).offset(offset);
        const results = rows.map((r) => ({
          ...r.b,
          createdByEmail: r.creatorEmail || null,
          createdByName: ((r.creatorFirstName || "") + " " + (r.creatorLastName || "")).trim() || null
        }));
        const countQuery = db.select({ count: sql2`count(*)` }).from(bookings).where(whereClause);
        const countResult = await countQuery.execute();
        const totalCount = Number(countResult[0]?.count || 0);
        return {
          bookings: results,
          pagination: {
            total: totalCount,
            page,
            pageSize,
            totalPages: Math.ceil(totalCount / pageSize)
          }
        };
      },
      // Tickets operations
      async createTicket(data) {
        const result = await db.insert(customerTickets).values({
          bookingId: data.bookingId,
          reason: data.reason,
          notes: data.notes,
          timeSlot: data.timeSlot,
          createdBy: data.createdBy
        }).returning();
        return result[0];
      },
      async updateTicket(id, update) {
        const result = await db.update(customerTickets).set({ ...update, updatedAt: (/* @__PURE__ */ new Date()).toISOString() }).where(eq(customerTickets.id, id)).returning();
        return result[0];
      },
      async softDeleteTicket(id) {
        const result = await db.update(customerTickets).set({ status: "deleted", deletedAt: (/* @__PURE__ */ new Date()).toISOString() }).where(eq(customerTickets.id, id)).returning();
        return result[0];
      },
      async getTickets(params) {
        const page = params.page ?? 1;
        const pageSize = params.pageSize ?? 10;
        const offset = (page - 1) * pageSize;
        const baseWhere = [sql2`deleted_at IS NULL`];
        if (params.phoneNumber) {
          const whereJoinParts = [...baseWhere, eq(bookings.phoneNumber, params.phoneNumber)];
          if (params.reason) whereJoinParts.push(eq(customerTickets.reason, params.reason));
          if (params.timeSlot) whereJoinParts.push(eq(customerTickets.timeSlot, params.timeSlot));
          if (params.startDate && params.endDate) {
            whereJoinParts.push(and(gte(customerTickets.createdAt, params.startDate), lte(customerTickets.createdAt, params.endDate)));
          }
          if (params.bookingId) whereJoinParts.push(eq(customerTickets.bookingId, params.bookingId));
          const whereClause = and(...whereJoinParts);
          const rows = await db.select({ ticket: customerTickets }).from(customerTickets).leftJoin(bookings, eq(bookings.id, customerTickets.bookingId)).where(whereClause).orderBy(desc(customerTickets.createdAt)).limit(pageSize).offset(offset);
          const countRes = await db.select({ count: sql2`count(*)` }).from(customerTickets).leftJoin(bookings, eq(bookings.id, customerTickets.bookingId)).where(whereClause).execute();
          const total = Number(countRes[0]?.count || 0);
          const tickets = rows.map((r) => r.ticket);
          return { tickets, pagination: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
        } else {
          const whereParts = [...baseWhere];
          if (params.bookingId) whereParts.push(eq(customerTickets.bookingId, params.bookingId));
          if (params.reason) whereParts.push(eq(customerTickets.reason, params.reason));
          if (params.timeSlot) whereParts.push(eq(customerTickets.timeSlot, params.timeSlot));
          if (params.startDate && params.endDate) {
            whereParts.push(and(gte(customerTickets.createdAt, params.startDate), lte(customerTickets.createdAt, params.endDate)));
          }
          const whereClause = and(...whereParts);
          const rows = await db.select().from(customerTickets).where(whereClause).orderBy(desc(customerTickets.createdAt)).limit(pageSize).offset(offset);
          const countRes = await db.select({ count: sql2`count(*)` }).from(customerTickets).where(whereClause).execute();
          const total = Number(countRes[0]?.count || 0);
          return { tickets: rows, pagination: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
        }
      },
      // Expense operations
      async createExpense(expenseData) {
        const result = await db.insert(expenses).values(expenseData).returning();
        return result[0];
      },
      async getAllExpenses(limit) {
        return db.query.expenses.findMany({
          orderBy: [desc(expenses.createdAt)],
          limit
        });
      },
      // Lead Info operations
      async createLeadInfo(data) {
        const existing = await db.query.leadInfos.findFirst({
          where: (leadInfos2, { and: and2, eq: eq2 }) => and2(
            eq2(leadInfos2.date, data.date),
            eq2(leadInfos2.shift, data.shift),
            eq2(leadInfos2.createdBy, data.createdBy)
          )
        });
        if (existing) return existing;
        const res = await db.insert(leadInfos).values(data).returning();
        return res[0];
      },
      async listLeadInfos(filters) {
        const whereParts = [];
        if (filters?.startDate) whereParts.push(gte(leadInfos.date, filters.startDate));
        if (filters?.endDate) whereParts.push(lte(leadInfos.date, filters.endDate));
        if (filters?.source) whereParts.push(eq(leadInfos.source, filters.source));
        const whereClause = whereParts.length ? and(...whereParts) : void 0;
        return db.query.leadInfos.findMany({ where: whereClause, orderBy: [desc(leadInfos.date), desc(leadInfos.createdAt)] });
      },
      async getLeadStats(filters) {
        const rows = await this.listLeadInfos(filters);
        const total = { totalLeads: 0, goodLeads: 0, badLeads: 0, callsMade: 0 };
        const byDate = /* @__PURE__ */ new Map();
        for (const r of rows) {
          total.totalLeads += Number(r.totalLeads || 0);
          total.goodLeads += Number(r.goodLeads || 0);
          total.badLeads += Number(r.badLeads || 0);
          total.callsMade += Number(r.callsMade || 0);
          const d = r.date;
          const curr = byDate.get(d) || { totalLeads: 0, goodLeads: 0, badLeads: 0, callsMade: 0 };
          curr.totalLeads += Number(r.totalLeads || 0);
          curr.goodLeads += Number(r.goodLeads || 0);
          curr.badLeads += Number(r.badLeads || 0);
          curr.callsMade += Number(r.callsMade || 0);
          byDate.set(d, curr);
        }
        const series = Array.from(byDate.entries()).sort((a, b) => a[0].localeCompare(b[0])).map(([date, v]) => ({ date, ...v }));
        return { total, series };
      },
      async createLeadNotificationsIfMissing(referenceDateISO) {
        const date = referenceDateISO;
        const rows = await db.query.leadInfos.findMany({ where: eq(leadInfos.date, date) });
        if (rows.length > 0) return { notified: 0 };
        const allUsers = await this.getAllUsers();
        let notified = 0;
        for (const u of allUsers) {
          try {
            await this.createNotification({ userId: u.id, title: `Missing lead info for ${date}`, body: "Please submit morning/evening lead info", type: "lead_info" });
            notified++;
          } catch {
          }
        }
        return { notified };
      },
      async exportLeadInfosCSV(filters) {
        const rows = await this.listLeadInfos(filters);
        const headers = ["Date", "Shift", "Source", "Total Leads", "Good Leads", "Bad Leads", "Calls Made", "Description", "Created By", "Created At"];
        const escape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
        const csv = [headers.join(",")].concat(rows.map((r) => [
          r.date,
          r.shift,
          r.source,
          r.totalLeads ?? 0,
          r.goodLeads ?? 0,
          r.badLeads ?? 0,
          r.callsMade ?? 0,
          r.description ?? "",
          r.createdBy ?? "",
          r.createdAt ?? ""
        ].map(escape).join(","))).join("\n");
        return csv;
      },
      async getExpensesByCategory(category) {
        return db.query.expenses.findMany({
          where: eq(expenses.category, category),
          orderBy: [desc(expenses.createdAt)]
        });
      },
      async getExpensesByDateRange(startDate, endDate) {
        return db.query.expenses.findMany({
          where: (expenses2, { and: and2, gte: gte2, lte: lte2 }) => and2(
            gte2(expenses2.expenseDate, startDate),
            lte2(expenses2.expenseDate, endDate)
          ),
          orderBy: [desc(expenses.createdAt)]
        });
      },
      // Login tracker operations
      async logLogin(entry) {
        const now = (/* @__PURE__ */ new Date()).toISOString();
        const row = await db.insert(loginTracker).values({
          id: randomUUID(),
          userId: entry.userId,
          email: entry.email || null,
          deviceType: entry.deviceType || null,
          userAgent: entry.userAgent || null,
          ipAddress: entry.ipAddress || null,
          loginTime: now
        }).returning();
        return row[0];
      },
      async logLogout(userId) {
        const rows = await db.select().from(loginTracker).where(and(eq(loginTracker.userId, userId), sql2`logout_time IS NULL`)).orderBy(desc(loginTracker.loginTime)).limit(1);
        const open = rows[0];
        if (!open) return null;
        const logoutTime = (/* @__PURE__ */ new Date()).toISOString();
        const durationSec = Math.max(0, Math.floor((new Date(logoutTime).getTime() - new Date(open.loginTime).getTime()) / 1e3));
        const updated = await db.update(loginTracker).set({ logoutTime, sessionDurationSec: durationSec }).where(eq(loginTracker.id, open.id)).returning();
        return updated[0];
      },
      async listLogins(filters) {
        const where = [];
        if (filters?.startDate && filters?.endDate) {
          where.push(sql2`login_time >= ${filters.startDate} AND login_time <= ${filters.endDate}`);
        }
        if (filters?.userId) where.push(eq(loginTracker.userId, filters.userId));
        if (filters?.email) where.push(eq(loginTracker.email, filters.email));
        const clause = where.length ? and(...where) : void 0;
        const rows = await db.select({
          log: loginTracker,
          firstName: users.firstName,
          lastName: users.lastName
        }).from(loginTracker).leftJoin(users, eq(loginTracker.userId, users.id)).where(clause).orderBy(desc(loginTracker.loginTime));
        return rows.map((r) => ({
          ...r.log,
          firstName: r.firstName || null,
          lastName: r.lastName || null
        }));
      },
      // Ad spend operations
      async createAdSpend(data) {
        try {
          console.log("Storage: Creating ad spend with data:", JSON.stringify(data, null, 2));
          const result = await db.insert(adSpends).values(data).returning();
          console.log("Storage: Ad spend created successfully:", result[0]);
          return result[0];
        } catch (error) {
          console.error("Storage: Error creating ad spend:", error);
          throw error;
        }
      },
      async updateAdSpend(id, update) {
        const result = await db.update(adSpends).set(update).where(eq(adSpends.id, id)).returning();
        return result[0];
      },
      async deleteAdSpend(id) {
        await db.delete(adSpends).where(eq(adSpends.id, id));
      },
      async getAdSpends(filters) {
        const whereParts = [];
        if (filters?.startDate && filters?.endDate) {
          whereParts.push(sql2`date >= ${filters.startDate} AND date <= ${filters.endDate}`);
        }
        if (filters?.campaignName) {
          whereParts.push(like(adSpends.campaignName, `%${filters.campaignName}%`));
        }
        if (filters?.platform) {
          whereParts.push(eq(adSpends.platform, filters.platform));
        }
        const whereClause = whereParts.length ? and(...whereParts) : void 0;
        const rows = await db.select().from(adSpends).where(whereClause).orderBy(desc(adSpends.date), desc(adSpends.createdAt));
        if (typeof filters?.maxCpl === "number") {
          return rows.filter((r) => (r.totalLeads || 0) > 0 && r.adSpend / r.totalLeads <= filters.maxCpl);
        }
        return rows;
      },
      // Leave application operations
      async createLeaveApplication(leaveData) {
        const result = await db.insert(leaveApplications).values(leaveData).returning();
        return result[0];
      },
      async getLeaveApplications() {
        return db.query.leaveApplications.findMany({
          orderBy: [desc(leaveApplications.createdAt)]
        });
      },
      async updateLeaveStatus(applicationId, status, reviewedBy) {
        const result = await db.update(leaveApplications).set({
          status,
          reviewedBy,
          reviewedAt: (/* @__PURE__ */ new Date()).toISOString()
        }).where(eq(leaveApplications.id, applicationId)).returning();
        return result[0];
      },
      // Feedbacks operations
      async listFeedbacks(filters, page = 1, pageSize = 20) {
        const whereParts = [];
        if (filters?.theatreName) whereParts.push(eq(feedbacks.theatreName, filters.theatreName));
        if (filters?.date) whereParts.push(eq(feedbacks.bookingDate, filters.date));
        if (filters?.timeSlot) whereParts.push(eq(feedbacks.timeSlot, filters.timeSlot));
        const whereClause = whereParts.length ? and(...whereParts) : void 0;
        const joined = await db.select({ fb: feedbacks, b: bookings }).from(feedbacks).leftJoin(bookings, eq(feedbacks.bookingId, bookings.id)).where(whereClause).orderBy(desc(feedbacks.createdAt));
        const latestByBooking = /* @__PURE__ */ new Map();
        for (const r of joined) {
          const f = r.fb;
          if (!latestByBooking.has(f.bookingId)) {
            latestByBooking.set(f.bookingId, {
              ...f,
              customerName: r.b?.customerName || null,
              phoneNumber: r.b?.phoneNumber || null
            });
          }
        }
        let list = Array.from(latestByBooking.values());
        if (typeof filters?.collected === "boolean") {
          list = list.filter((r) => r.collected === filters.collected);
        }
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        const total = list.length;
        const start = Math.max(0, (page - 1) * pageSize);
        const paged = list.slice(start, start + pageSize);
        return { rows: paged, pagination: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
      },
      async getLatestFeedbackForBooking(bookingId) {
        const rows = await db.query.feedbacks.findMany({ where: eq(feedbacks.bookingId, bookingId), orderBy: [desc(feedbacks.createdAt)], limit: 1 });
        return rows?.[0] || null;
      },
      async upsertFeedback(data) {
        if (data.id) {
          const existingRows = await db.query.feedbacks.findMany({ where: eq(feedbacks.id, data.id), limit: 1 });
          const existing = existingRows?.[0];
          const res2 = await db.update(feedbacks).set({
            bookingId: data.bookingId || existing?.bookingId,
            bookingDate: (data.bookingDate !== void 0 ? data.bookingDate : existing?.bookingDate) ?? null,
            timeSlot: (data.timeSlot !== void 0 ? data.timeSlot : existing?.timeSlot) ?? null,
            theatreName: (data.theatreName !== void 0 ? data.theatreName : existing?.theatreName) ?? null,
            customerName: (data.customerName !== void 0 ? data.customerName : existing?.customerName) ?? null,
            phoneNumber: (data.phoneNumber !== void 0 ? data.phoneNumber : existing?.phoneNumber) ?? null,
            collected: data.collected,
            reason: data.collected ? null : data.reason !== void 0 ? data.reason : existing?.reason ?? null,
            updatedAt: sql2`(CURRENT_TIMESTAMP)`
          }).where(eq(feedbacks.id, data.id)).returning();
          return res2[0];
        }
        const latest = await db.query.feedbacks.findMany({
          where: eq(feedbacks.bookingId, data.bookingId),
          orderBy: [desc(feedbacks.createdAt)],
          limit: 1
        });
        if (latest && latest[0]) {
          const cur = latest[0];
          const res2 = await db.update(feedbacks).set({
            bookingId: data.bookingId || cur.bookingId,
            bookingDate: (data.bookingDate !== void 0 ? data.bookingDate : cur.bookingDate) ?? null,
            timeSlot: (data.timeSlot !== void 0 ? data.timeSlot : cur.timeSlot) ?? null,
            theatreName: (data.theatreName !== void 0 ? data.theatreName : cur.theatreName) ?? null,
            customerName: (data.customerName !== void 0 ? data.customerName : cur.customerName) ?? null,
            phoneNumber: (data.phoneNumber !== void 0 ? data.phoneNumber : cur.phoneNumber) ?? null,
            collected: data.collected,
            reason: data.collected ? null : data.reason !== void 0 ? data.reason : cur.reason ?? null,
            updatedAt: sql2`(CURRENT_TIMESTAMP)`
          }).where(eq(feedbacks.id, latest[0].id)).returning();
          return res2[0];
        }
        const res = await db.insert(feedbacks).values({
          bookingId: data.bookingId,
          bookingDate: data.bookingDate ?? null,
          timeSlot: data.timeSlot ?? null,
          theatreName: data.theatreName ?? null,
          customerName: data.customerName ?? null,
          phoneNumber: data.phoneNumber ?? null,
          collected: data.collected,
          reason: data.collected ? null : data.reason ?? null,
          createdBy: data.createdBy ?? null
        }).returning();
        return res[0];
      },
      // Follow-ups operations (extend for feedback type)
      async createFollowUpForFeedback(input) {
        const res = await db.insert(followUps).values({
          bookingId: input.bookingId ?? null,
          customerName: input.customerName ?? null,
          phoneNumber: input.phoneNumber ?? null,
          reason: input.reason,
          type: "feedback",
          status: "pending",
          dueAt: input.dueAt ?? new Date(Date.now() + 24 * 60 * 60 * 1e3).toISOString(),
          createdBy: input.createdBy ?? null
        }).returning();
        return res[0];
      },
      async markFollowUpCompleted(id) {
        const updated = await db.update(followUps).set({ status: "completed", completedAt: (/* @__PURE__ */ new Date()).toISOString() }).where(eq(followUps.id, id)).returning();
        try {
          const fu = await db.query.followUps.findFirst({ where: eq(followUps.id, id) });
          const bookingId = fu?.bookingId;
          if (bookingId) {
            const fbRows = await db.query.feedbacks.findMany({
              where: eq(feedbacks.bookingId, bookingId),
              orderBy: [desc(feedbacks.createdAt)],
              limit: 1
            });
            const latest = fbRows[0];
            if (latest) {
              await db.update(feedbacks).set({ collected: true, reason: null, updatedAt: sql2`(CURRENT_TIMESTAMP)` }).where(eq(feedbacks.id, latest.id));
            } else {
              const booking = await db.query.bookings.findFirst({ where: eq(bookings.id, bookingId) });
              await db.insert(feedbacks).values({
                bookingId,
                bookingDate: booking?.bookingDate || null,
                timeSlot: booking?.timeSlot || null,
                theatreName: booking?.theatreName || null,
                customerName: booking?.customerName || null,
                phoneNumber: booking?.phoneNumber || null,
                collected: true,
                reason: null,
                createdBy: fu?.createdBy || null
              });
            }
            const openFus = await db.query.followUps.findMany({
              where: and(eq(followUps.bookingId, bookingId), eq(followUps.type, "feedback"), eq(followUps.status, "pending"))
            });
            for (const x of openFus) {
              await db.update(followUps).set({ status: "completed", completedAt: (/* @__PURE__ */ new Date()).toISOString() }).where(eq(followUps.id, x.id));
            }
          }
        } catch (e) {
          console.warn("Failed to flip feedback to collected on follow-up completion:", e);
        }
        return updated[0];
      },
      async cancelFollowUp(id) {
        const res = await db.update(followUps).set({ status: "cancelled", completedAt: (/* @__PURE__ */ new Date()).toISOString() }).where(eq(followUps.id, id)).returning();
        return res[0];
      },
      async closePendingFollowUpsForBooking(bookingId) {
        const pending = await db.query.followUps.findMany({
          where: and(eq(followUps.bookingId, bookingId), eq(followUps.type, "feedback"), eq(followUps.status, "pending"))
        });
        for (const p of pending) {
          await db.update(followUps).set({ status: "completed", completedAt: (/* @__PURE__ */ new Date()).toISOString() }).where(eq(followUps.id, p.id));
        }
        return pending.length;
      },
      async listFollowUps(filters) {
        const whereParts = [];
        if (filters?.type) whereParts.push(eq(followUps.type, filters.type));
        if (filters?.status) whereParts.push(eq(followUps.status, filters.status));
        const whereClause = whereParts.length ? and(...whereParts) : void 0;
        return db.query.followUps.findMany({ where: whereClause, orderBy: [desc(followUps.createdAt)] });
      },
      async listBookingsNeedingFeedback(filters, page = 1, pageSize = 20) {
        const offset = (page - 1) * pageSize;
        const whereParts = [];
        if (filters?.theatreName) whereParts.push(eq(bookings.theatreName, filters.theatreName));
        if (filters?.date) whereParts.push(eq(bookings.bookingDate, filters.date));
        if (filters?.timeSlot) whereParts.push(eq(bookings.timeSlot, filters.timeSlot));
        const whereClause = whereParts.length ? and(...whereParts) : void 0;
        const candidate = await db.query.bookings.findMany({ where: whereClause, orderBy: [desc(bookings.createdAt)], limit: pageSize, offset });
        const bookingIds = candidate.map((b) => b.id);
        let collectedMap = /* @__PURE__ */ new Map();
        let latestFeedbackByBooking = /* @__PURE__ */ new Map();
        if (bookingIds.length) {
          const fbRows = await db.query.feedbacks.findMany({
            where: (feedbacks2, { inArray: inArray2 }) => inArray2(feedbacks2.bookingId, bookingIds)
          });
          for (const f of fbRows) {
            if (f.collected) collectedMap.set(f.bookingId, true);
            const prev = latestFeedbackByBooking.get(f.bookingId);
            if (!prev) {
              latestFeedbackByBooking.set(f.bookingId, f);
            } else {
              const prevT = new Date(prev.createdAt).getTime();
              const curT = new Date(f.createdAt).getTime();
              if (!Number.isFinite(prevT) || Number.isFinite(curT) && curT > prevT) {
                latestFeedbackByBooking.set(f.bookingId, f);
              }
            }
          }
        }
        const rows = candidate.filter((b) => !collectedMap.get(b.id)).map((b) => {
          const fb = latestFeedbackByBooking.get(b.id);
          return {
            ...b,
            collected: fb?.collected ?? null,
            reason: fb?.reason ?? null
          };
        });
        const totalRow = await db.select({ count: sql2`COUNT(*)` }).from(bookings).where(whereClause);
        const totalApprox = Number(totalRow?.[0]?.count || 0);
        return { rows, pagination: { total: totalApprox, page, pageSize, totalPages: Math.ceil(totalApprox / pageSize) } };
      },
      // Feedback SLA: notify overdue follow-ups (>1 day)
      async notifyOverdueFeedbackFollowUps() {
        const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1e3).toISOString();
        const overdue = await db.select().from(followUps).where(and(eq(followUps.type, "feedback"), eq(followUps.status, "pending"), sql2`${followUps.dueAt} < ${cutoff}`, sql2`${followUps.notifiedOverdueAt} IS NULL`));
        if (!overdue.length) return [];
        const allUsers = await db.query.users.findMany();
        const toNotify = allUsers;
        const created = [];
        for (const fu of overdue) {
          for (const u of toNotify) {
            const n = await db.insert(notifications).values({
              userId: u.id,
              title: "Feedback follow-up overdue",
              body: `Follow-up for booking ${fu.bookingId || ""} is overdue`,
              type: "feedback",
              relatedType: "follow_up",
              relatedId: fu.id
            }).returning();
            created.push(n[0]);
          }
          await db.update(followUps).set({ notifiedOverdueAt: (/* @__PURE__ */ new Date()).toISOString() }).where(eq(followUps.id, fu.id));
        }
        return created;
      },
      async exportFeedbacksCSV(filters) {
        const whereParts = [];
        if (typeof filters?.collected === "boolean") whereParts.push(eq(feedbacks.collected, filters.collected));
        if (filters?.theatreName) whereParts.push(eq(feedbacks.theatreName, filters.theatreName));
        if (filters?.date) whereParts.push(eq(feedbacks.bookingDate, filters.date));
        if (filters?.timeSlot) whereParts.push(eq(feedbacks.timeSlot, filters.timeSlot));
        const whereClause = whereParts.length ? and(...whereParts) : void 0;
        const rows = await db.query.feedbacks.findMany({ where: whereClause, orderBy: [desc(feedbacks.createdAt)] });
        const headers = ["Booking ID", "Theatre", "Date", "Time Slot", "Collected", "Reason", "Created At"];
        const csv = [headers.join(",")].concat(rows.map((r) => [
          r.bookingId,
          r.theatreName || "",
          r.bookingDate || "",
          r.timeSlot || "",
          r.collected ? "Yes" : "No",
          (r.reason || "").replace(/"/g, '""'),
          r.createdAt
        ].map((v) => typeof v === "string" ? `"${v}"` : String(v)).join(","))).join("\n");
        return csv;
      },
      // Leave types operations
      async getLeaveTypes() {
        return db.query.leaveTypes.findMany();
      },
      async upsertLeaveType(data) {
        if (data.id) {
          const result2 = await db.update(leaveTypes).set({ code: data.code, name: data.name, defaultAnnual: data.defaultAnnual ?? 0, active: data.active ?? true }).where(eq(leaveTypes.id, data.id)).returning();
          return result2[0];
        }
        const result = await db.insert(leaveTypes).values({ code: data.code, name: data.name, defaultAnnual: data.defaultAnnual ?? 0, active: data.active ?? true }).returning();
        return result[0];
      },
      // Leave balance operations
      async getLeaveBalancesByUser(userId, year) {
        const yr = year ?? (/* @__PURE__ */ new Date()).getFullYear();
        return db.query.leaveBalances.findMany({
          where: and(eq(leaveBalances.userId, userId), eq(leaveBalances.year, yr))
        });
      },
      async setLeaveBalance(userId, leaveTypeCode, year, allocated) {
        const existing = await db.query.leaveBalances.findFirst({
          where: and(eq(leaveBalances.userId, userId), eq(leaveBalances.leaveTypeCode, leaveTypeCode), eq(leaveBalances.year, year))
        });
        if (existing) {
          const res2 = await db.update(leaveBalances).set({ allocated }).where(eq(leaveBalances.id, existing.id)).returning();
          return res2[0];
        }
        const res = await db.insert(leaveBalances).values({ userId, leaveTypeCode, year, allocated, used: 0, carriedOver: 0 }).returning();
        return res[0];
      },
      async adjustLeaveUsed(userId, leaveTypeCode, year, delta) {
        const existing = await db.query.leaveBalances.findFirst({
          where: and(eq(leaveBalances.userId, userId), eq(leaveBalances.leaveTypeCode, leaveTypeCode), eq(leaveBalances.year, year))
        });
        if (!existing) {
          const res2 = await db.insert(leaveBalances).values({ userId, leaveTypeCode, year, allocated: 0, used: Math.max(0, delta), carriedOver: 0 }).returning();
          return res2[0];
        }
        const newUsed = Math.max(0, Number(existing.used) + delta);
        const res = await db.update(leaveBalances).set({ used: newUsed }).where(eq(leaveBalances.id, existing.id)).returning();
        return res[0];
      },
      // Notifications operations
      async createNotification(data) {
        const result = await db.insert(notifications).values({
          userId: data.userId,
          title: data.title,
          body: data.body ?? null,
          type: data.type ?? "leave",
          relatedType: data.relatedType ?? null,
          relatedId: data.relatedId ?? null
        }).returning();
        return result[0];
      },
      async listNotifications(userId) {
        return db.query.notifications.findMany({ where: eq(notifications.userId, userId), orderBy: [desc(notifications.createdAt)] });
      },
      async markNotificationRead(id, isRead = true) {
        const result = await db.update(notifications).set({ isRead }).where(eq(notifications.id, id)).returning();
        return result[0];
      },
      // Calendar operations
      async createCalendarEvent(eventData) {
        const result = await db.insert(calendarEvents).values(eventData).returning();
        return result[0];
      },
      async getCalendarEventByBookingId(bookingId) {
        return db.query.calendarEvents.findFirst({
          where: eq(calendarEvents.bookingId, bookingId)
        });
      },
      async updateCalendarEvent(eventId, updateData) {
        const result = await db.update(calendarEvents).set(updateData).where(eq(calendarEvents.id, eventId)).returning();
        return result[0];
      },
      async deleteCalendarEvent(eventId) {
        await db.delete(calendarEvents).where(eq(calendarEvents.id, eventId));
      },
      // Login tracker operations
      async logLogin(data) {
        const row = (await db.insert(loginTracker).values({
          userId: data.userId,
          email: data.email ?? null,
          loginTime: (/* @__PURE__ */ new Date()).toISOString(),
          deviceType: data.deviceType ?? null,
          userAgent: data.userAgent ?? null,
          ipAddress: data.ipAddress ?? null
        }).returning())[0];
        return row;
      },
      async logLogout(userId) {
        const open = await db.query.loginTracker.findMany({
          where: eq(loginTracker.userId, userId),
          orderBy: [desc(loginTracker.loginTime)],
          limit: 1
        });
        const last = open?.[0];
        if (!last || last.logoutTime) return null;
        const logoutTime = (/* @__PURE__ */ new Date()).toISOString();
        const sessionDurationSec = Math.max(0, Math.floor((new Date(logoutTime).getTime() - new Date(last.loginTime).getTime()) / 1e3));
        const updated = await db.update(loginTracker).set({ logoutTime, sessionDurationSec }).where(eq(loginTracker.id, last.id)).returning();
        return updated[0];
      },
      async listLogins(params) {
        const page = params.page ?? 1;
        const pageSize = params.pageSize ?? 20;
        const offset = (page - 1) * pageSize;
        const filters = [];
        if (params.startDate) filters.push(gte(loginTracker.loginTime, params.startDate));
        if (params.endDate) filters.push(lte(loginTracker.loginTime, params.endDate));
        if (params.userId) filters.push(eq(loginTracker.userId, params.userId));
        if (params.email) filters.push(like(loginTracker.email, `%${params.email}%`));
        const whereClause = filters.length ? and(...filters) : void 0;
        const rows = await db.query.loginTracker.findMany({ where: whereClause, orderBy: [desc(loginTracker.loginTime)], limit: pageSize, offset });
        const count = await db.select({ count: sql2`COUNT(*)` }).from(loginTracker).where(whereClause);
        const total = Number(count?.[0]?.count || 0);
        return { rows, pagination: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
      },
      // Activity log operations
      async logActivity(userId, action, resourceType, resourceId, details) {
        return db.insert(activityLogs).values({
          userId,
          action,
          resourceType,
          resourceId,
          details
        }).returning();
      },
      // Analytics operations
      async getDailyRevenue(daysOrFilters = 7) {
        const computeNet = (b) => {
          const total = Number(b.totalAmount || 0);
          const isRefunded = b.refundStatus === "approved";
          const refund = isRefunded ? Math.max(0, Math.min(Number(b.refundAmount || 0), total)) : 0;
          const netTotal = Math.max(0, total - refund);
          const isFullRefund = total > 0 ? refund >= total - 0.01 : false;
          return { netTotal, isFullRefund, refund };
        };
        const result = [];
        const toYMD = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const addDaysYmd = (ymd, days) => {
          const [y, m, day] = ymd.split("-").map(Number);
          const d = new Date(y, m - 1, day);
          d.setDate(d.getDate() + days);
          return toYMD(d);
        };
        let startStr;
        let endStr;
        if (typeof daysOrFilters === "object") {
          const { startDate, endDate } = daysOrFilters || {};
          const today = toYMD(/* @__PURE__ */ new Date());
          startStr = startDate && String(startDate) || today;
          endStr = endDate && String(endDate) || today;
        } else {
          const days = daysOrFilters;
          const today = toYMD(/* @__PURE__ */ new Date());
          endStr = today;
          startStr = addDaysYmd(today, -(days - 1));
        }
        let cursor = startStr;
        while (cursor <= endStr) {
          const dailyBookings = await db.query.bookings.findMany({ where: eq(bookings.bookingDate, cursor) });
          const revenue = dailyBookings.reduce((sum, b) => {
            const { netTotal } = computeNet(b);
            return sum + netTotal;
          }, 0);
          const nonRefundedCount = dailyBookings.reduce((count, b) => count + (computeNet(b).isFullRefund ? 0 : 1), 0);
          const refundedCount = dailyBookings.reduce((count, b) => count + (b.refundStatus === "approved" && Number(b.refundAmount || 0) > 0 ? 1 : 0), 0);
          const refundAmount = dailyBookings.reduce((sum, b) => sum + computeNet(b).refund, 0);
          result.push({ date: cursor, revenue, bookings: nonRefundedCount, refunded: refundedCount, refundAmount });
          cursor = addDaysYmd(cursor, 1);
        }
        return result;
      },
      async getPaymentMethodBreakdown(filters) {
        const computeNetSplit = (b) => {
          const total = Number(b.totalAmount || 0);
          const cash2 = Number(b.cashAmount || 0);
          const upi2 = Number(b.upiAmount || 0);
          const isRefunded = b.refundStatus === "approved";
          const refund = isRefunded ? Math.max(0, Math.min(Number(b.refundAmount || 0), total)) : 0;
          if (total <= 0 || refund <= 0) return { netCash: cash2, netUpi: upi2 };
          const cashShare = cash2 / total;
          const upiShare = upi2 / total;
          const netCash = Math.max(0, cash2 - refund * cashShare);
          const netUpi = Math.max(0, upi2 - refund * upiShare);
          return { netCash, netUpi };
        };
        const whereParts = [];
        if (filters?.startDate) whereParts.push(gte(bookings.bookingDate, filters.startDate));
        if (filters?.endDate) whereParts.push(lte(bookings.bookingDate, filters.endDate));
        const whereClause = whereParts.length ? and(...whereParts) : void 0;
        const allBookings = await db.query.bookings.findMany({ where: whereClause });
        let cash = 0;
        let upi = 0;
        for (const b of allBookings) {
          const { netCash, netUpi } = computeNetSplit(b);
          cash += netCash;
          upi += netUpi;
        }
        return { cash, upi };
      },
      async getTimeSlotPerformance(filters) {
        const computeNet = (b) => {
          const total = Number(b.totalAmount || 0);
          const isRefunded = b.refundStatus === "approved";
          const refund = isRefunded ? Math.max(0, Math.min(Number(b.refundAmount || 0), total)) : 0;
          return Math.max(0, total - refund);
        };
        const whereParts = [];
        if (filters?.startDate) whereParts.push(gte(bookings.bookingDate, filters.startDate));
        if (filters?.endDate) whereParts.push(lte(bookings.bookingDate, filters.endDate));
        const whereClause = whereParts.length ? and(...whereParts) : void 0;
        const allBookings = await db.query.bookings.findMany({ where: whereClause });
        const slotMap = /* @__PURE__ */ new Map();
        for (const booking of allBookings) {
          const slot = booking.timeSlot;
          if (!slotMap.has(slot)) {
            slotMap.set(slot, { timeSlot: slot, bookings: 0, revenue: 0 });
          }
          const slotData = slotMap.get(slot);
          slotData.bookings += 1;
          slotData.revenue += computeNet(booking);
        }
        return Array.from(slotMap.values());
      },
      // Configuration operations
      async getConfig() {
        const defaultConfig = {
          theatres: ["Theatre 1", "Theatre 2", "Theatre 3"],
          timeSlots: ["10:00 AM", "1:00 PM", "4:00 PM", "7:00 PM"],
          expenseCategories: ["Utilities", "Maintenance", "Staff Salaries", "Equipment", "Marketing", "Rent", "Supplies", "Insurance", "Other"],
          expenseCreators: ["Kumar", "Rahul", "Priya", "Amit", "Sneha"],
          integrationSettings: {}
        };
        try {
          const theatresConfig = await db.query.configurations.findFirst({
            where: eq(configurations.key, "theatres")
          });
          const timeSlotsConfig = await db.query.configurations.findFirst({
            where: eq(configurations.key, "timeSlots")
          });
          const expenseCategoriesConfig = await db.query.configurations.findFirst({
            where: eq(configurations.key, "expenseCategories")
          });
          const expenseCreatorsConfig = await db.query.configurations.findFirst({
            where: eq(configurations.key, "expenseCreators")
          });
          const integrationSettingsConfig = await db.query.configurations.findFirst({
            where: eq(configurations.key, "integrationSettings")
          });
          return {
            theatres: theatresConfig ? JSON.parse(theatresConfig.value) : defaultConfig.theatres,
            timeSlots: timeSlotsConfig ? JSON.parse(timeSlotsConfig.value) : defaultConfig.timeSlots,
            expenseCategories: expenseCategoriesConfig ? JSON.parse(expenseCategoriesConfig.value) : defaultConfig.expenseCategories,
            expenseCreators: expenseCreatorsConfig ? JSON.parse(expenseCreatorsConfig.value) : defaultConfig.expenseCreators,
            integrationSettings: integrationSettingsConfig ? JSON.parse(integrationSettingsConfig.value) : defaultConfig.integrationSettings
          };
        } catch (error) {
          console.error("Error fetching configuration:", error);
          return defaultConfig;
        }
      },
      async updateConfig({ theatres, timeSlots, expenseCategories, expenseCreators, integrationSettings }, userId) {
        try {
          await db.insert(configurations).values({
            key: "theatres",
            value: JSON.stringify(theatres),
            updatedBy: userId
          }).onConflictDoUpdate({
            target: configurations.key,
            set: {
              value: JSON.stringify(theatres),
              updatedBy: userId,
              updatedAt: sql2`(CURRENT_TIMESTAMP)`
            }
          });
          await db.insert(configurations).values({
            key: "timeSlots",
            value: JSON.stringify(timeSlots),
            updatedBy: userId
          }).onConflictDoUpdate({
            target: configurations.key,
            set: {
              value: JSON.stringify(timeSlots),
              updatedBy: userId,
              updatedAt: sql2`(CURRENT_TIMESTAMP)`
            }
          });
          if (expenseCategories) {
            await db.insert(configurations).values({
              key: "expenseCategories",
              value: JSON.stringify(expenseCategories),
              updatedBy: userId
            }).onConflictDoUpdate({
              target: configurations.key,
              set: {
                value: JSON.stringify(expenseCategories),
                updatedBy: userId,
                updatedAt: sql2`(CURRENT_TIMESTAMP)`
              }
            });
          }
          if (expenseCreators) {
            await db.insert(configurations).values({
              key: "expenseCreators",
              value: JSON.stringify(expenseCreators),
              updatedBy: userId
            }).onConflictDoUpdate({
              target: configurations.key,
              set: {
                value: JSON.stringify(expenseCreators),
                updatedBy: userId,
                updatedAt: sql2`(CURRENT_TIMESTAMP)`
              }
            });
          }
          if (integrationSettings) {
            await db.insert(configurations).values({
              key: "integrationSettings",
              value: JSON.stringify(integrationSettings),
              updatedBy: userId
            }).onConflictDoUpdate({
              target: configurations.key,
              set: {
                value: JSON.stringify(integrationSettings),
                updatedBy: userId,
                updatedAt: sql2`(CURRENT_TIMESTAMP)`
              }
            });
          }
          return { theatres, timeSlots, expenseCategories, expenseCreators, integrationSettings };
        } catch (error) {
          console.error("Error updating configuration:", error);
          throw error;
        }
      },
      // Sales report operations
      async getSalesReports() {
        return db.query.salesReports.findMany({
          orderBy: [desc(salesReports.createdAt)]
        });
      },
      async generateDailySalesReport(reportDate, reportData) {
        const result = await db.insert(salesReports).values({
          reportDate,
          ...reportData
        }).returning();
        return result[0];
      },
      // Daily Income operations
      async getDailyIncomes(filters) {
        let whereConditions = [];
        if (filters?.startDate) {
          whereConditions.push(sql2`${dailyIncome.date} >= ${filters.startDate}`);
        }
        if (filters?.endDate) {
          whereConditions.push(sql2`${dailyIncome.date} <= ${filters.endDate}`);
        }
        return db.query.dailyIncome.findMany({
          where: whereConditions.length > 0 ? and(...whereConditions) : void 0,
          orderBy: [desc(dailyIncome.date)]
        });
      },
      // Revenue Goals operations
      async setMonthlyGoal(data) {
        const parsed = insertRevenueGoalSchema.parse(data);
        const existing = await db.query.revenueGoals.findFirst({
          where: eq(revenueGoals.month, parsed.month)
        });
        if (existing) {
          const updated = await db.update(revenueGoals).set({ goalAmount: parsed.goalAmount, updatedAt: sql2`(CURRENT_TIMESTAMP)` }).where(eq(revenueGoals.id, existing.id)).returning();
          return updated[0];
        } else {
          const created = await db.insert(revenueGoals).values({ ...parsed, createdBy: data.createdBy }).returning();
          return created[0];
        }
      },
      async getMonthlyGoal(month) {
        return db.query.revenueGoals.findFirst({
          where: eq(revenueGoals.month, month)
        });
      },
      async getRevenueProgress(month) {
        const goal = await this.getMonthlyGoal(month);
        if (!goal) return { goal: null, currentRevenue: 0, progress: 0 };
        const [year, monthNum] = month.split("-").map(Number);
        const startDate = new Date(year, monthNum - 1, 1);
        const endDate = new Date(year, monthNum, 0);
        const toLocalYmd = (d) => {
          const tz = d.getTimezoneOffset();
          const local = new Date(d.getTime() - tz * 6e4);
          return local.toISOString().split("T")[0];
        };
        const startDateStr = toLocalYmd(startDate);
        const endDateStr = toLocalYmd(endDate);
        const monthBookings = await db.query.bookings.findMany({
          where: and(
            gte(bookings.bookingDate, startDateStr),
            lte(bookings.bookingDate, endDateStr)
          )
        });
        const computeNet = (b) => {
          const total = Number(b.totalAmount || 0);
          const isRefunded = b.refundStatus === "approved";
          const refund = isRefunded ? Math.max(0, Math.min(Number(b.refundAmount || 0), total)) : 0;
          const netTotal = Math.max(0, total - refund);
          return { netTotal };
        };
        const currentRevenue = monthBookings.reduce((sum, b) => {
          const { netTotal } = computeNet(b);
          return sum + netTotal;
        }, 0);
        const progress = goal.goalAmount > 0 ? currentRevenue / goal.goalAmount * 100 : 0;
        return {
          goal,
          currentRevenue,
          progress: Math.min(progress, 100)
          // Cap at 100%
        };
      },
      async checkAndCreateRevenueNotifications(month) {
        const progress = await this.getRevenueProgress(month);
        if (!progress.goal) return { created: 0 };
        const today = /* @__PURE__ */ new Date();
        const currentMonth = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0");
        if (month !== currentMonth) return { created: 0 };
        const dayOfMonth = today.getDate();
        const isMiddleOfMonth = dayOfMonth >= 14 && dayOfMonth <= 16;
        let created = 0;
        if (isMiddleOfMonth && progress.progress < 50) {
          const admins = await db.query.users.findMany({ where: eq(users.role, "admin") });
          const existingNotification = await db.query.notifications.findFirst({
            where: and(
              eq(notifications.type, "revenue-alert"),
              eq(notifications.relatedId, `${month}-midmonth`)
            )
          });
          if (!existingNotification) {
            for (const admin of admins) {
              await db.insert(notifications).values({
                userId: admin.id,
                title: "Revenue Below Target",
                body: `Revenue below 50% of target at mid-month (${progress.progress.toFixed(1)}%). Please review strategy.`,
                type: "revenue-alert",
                relatedType: "revenue",
                relatedId: `${month}-midmonth`
              });
              created++;
            }
          }
        }
        return { created };
      },
      async checkCancellationRate() {
        const thirtyDaysAgo = /* @__PURE__ */ new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const startDate = thirtyDaysAgo.toISOString().split("T")[0];
        const totalBookings = await db.select({
          count: sql2`COUNT(*)`
        }).from(bookings).where(gte(bookings.bookingDate, startDate));
        const cancelledBookings = await db.select({
          count: sql2`COUNT(*)`
        }).from(bookings).where(and(
          gte(bookings.bookingDate, startDate),
          eq(bookings.refundStatus, "approved")
        ));
        const total = totalBookings[0]?.count || 0;
        const cancelled = cancelledBookings[0]?.count || 0;
        const cancellationRate = total > 0 ? cancelled / total * 100 : 0;
        let created = 0;
        if (cancellationRate > 20) {
          const admins = await db.query.users.findMany({ where: eq(users.role, "admin") });
          const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
          const existingNotification = await db.query.notifications.findFirst({
            where: and(
              eq(notifications.type, "cancellation-alert"),
              eq(notifications.relatedId, today)
            )
          });
          if (!existingNotification) {
            for (const admin of admins) {
              await db.insert(notifications).values({
                userId: admin.id,
                title: "High Cancellation Rate Detected",
                body: `Cancellation rate is ${cancellationRate.toFixed(1)}% (${cancelled}/${total} bookings). Investigate immediately.`,
                type: "cancellation-alert",
                relatedType: "bookings",
                relatedId: today
              });
              created++;
            }
          }
        }
        return { created, cancellationRate, total, cancelled };
      },
      async markNotificationAsRead(notificationId, userId) {
        const notification = await db.query.notifications.findFirst({
          where: and(
            eq(notifications.id, notificationId),
            eq(notifications.userId, userId)
          )
        });
        if (!notification) {
          throw new Error("Notification not found");
        }
        const updated = await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, notificationId)).returning();
        return updated[0];
      },
      // Google Tokens management
      async getGoogleToken() {
        try {
          const token = await db.query.googleTokens.findFirst({
            orderBy: [desc(googleTokens.updatedAt)]
          });
          return token;
        } catch (error) {
          console.error("Error getting Google token:", error);
          return null;
        }
      },
      async setGoogleToken(tokenData) {
        try {
          await db.delete(googleTokens);
          const result = await db.insert(googleTokens).values({
            access_token: tokenData.access_token,
            refresh_token: tokenData.refresh_token,
            expiry_date: tokenData.expiry_date,
            token_type: tokenData.token_type || "Bearer",
            scope: tokenData.scope
          }).returning();
          return result[0];
        } catch (error) {
          console.error("Error setting Google token:", error);
          throw error;
        }
      },
      async deleteGoogleToken() {
        try {
          await db.delete(googleTokens);
          return true;
        } catch (error) {
          console.error("Error deleting Google token:", error);
          throw error;
        }
      }
    };
  }
});

// server/devAuth.ts
import session from "express-session";
var isAuthenticated, requireRole, requireAdmin;
var init_devAuth = __esm({
  "server/devAuth.ts"() {
    "use strict";
    init_storage();
    isAuthenticated = async (req, res, next) => {
      const sessionUser = req.session?.user;
      if (!sessionUser) {
        return res.status(401).json({ message: "Unauthorized - Please login" });
      }
      req.user = sessionUser;
      next();
    };
    requireRole = (allowedRoles) => {
      return async (req, res, next) => {
        const user = req.user;
        if (!user) {
          return res.status(401).json({ message: "Unauthorized - Please login" });
        }
        try {
          const dbUser = await storage.getUser(user.claims.sub);
          const userRole = dbUser?.role || "employee";
          if (!allowedRoles.includes(userRole)) {
            return res.status(403).json({
              message: `Access denied. Required role: ${allowedRoles.join(" or ")}. Your role: ${userRole}`
            });
          }
          req.userRole = userRole;
          next();
        } catch (error) {
          console.error("Error checking user role:", error);
          return res.status(500).json({ message: "Error verifying user permissions" });
        }
      };
    };
    requireAdmin = requireRole(["admin"]);
  }
});

// server/google.ts
var google_exports = {};
__export(google_exports, {
  createOAuth2Client: () => createOAuth2Client,
  exchangeCodeForTokens: () => exchangeCodeForTokens,
  getAuthUrl: () => getAuthUrl,
  getCalendarClient: () => getCalendarClient
});
import { google } from "googleapis";
function createOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error("Missing Google OAuth2 environment variables: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI");
  }
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}
async function getCalendarClient() {
  try {
    const oauth2Client = createOAuth2Client();
    const tokens = await storage.getGoogleToken();
    if (!tokens) {
      console.log("No Google tokens found in storage");
      return null;
    }
    oauth2Client.setCredentials({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expiry_date: tokens.expiry_date,
      token_type: tokens.token_type || "Bearer"
    });
    oauth2Client.on("tokens", async (newTokens) => {
      try {
        await storage.setGoogleToken({
          access_token: newTokens.access_token || tokens.access_token,
          refresh_token: newTokens.refresh_token || tokens.refresh_token,
          expiry_date: newTokens.expiry_date,
          token_type: newTokens.token_type || tokens.token_type
        });
        console.log("Google tokens refreshed and saved");
      } catch (error) {
        console.error("Failed to save refreshed Google tokens:", error);
      }
    });
    return google.calendar({ version: "v3", auth: oauth2Client });
  } catch (error) {
    console.error("Failed to create Google Calendar client:", error);
    return null;
  }
}
async function exchangeCodeForTokens(code) {
  const oauth2Client = createOAuth2Client();
  try {
    const { tokens } = await oauth2Client.getToken(code);
    await storage.setGoogleToken({
      access_token: tokens.access_token || void 0,
      refresh_token: tokens.refresh_token || void 0,
      expiry_date: tokens.expiry_date || void 0,
      token_type: tokens.token_type || "Bearer"
    });
    console.log("Google OAuth tokens obtained and stored successfully");
    return tokens;
  } catch (error) {
    console.error("Failed to exchange authorization code for tokens:", error);
    throw error;
  }
}
function getAuthUrl(scopes = ["https://www.googleapis.com/auth/calendar.readonly"]) {
  const oauth2Client = createOAuth2Client();
  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    scope: scopes,
    prompt: "consent"
    // Force consent to get refresh token
  });
}
var init_google = __esm({
  "server/google.ts"() {
    "use strict";
    init_storage();
  }
});

// server/calendar-sync.ts
var calendar_sync_exports = {};
__export(calendar_sync_exports, {
  syncGoogleCalendarToBookings: () => syncGoogleCalendarToBookings,
  testEventParsing: () => testEventParsing
});
function parseEventToBooking(summary, description = "", validTheaterNames = []) {
  const fullText = (summary + "\n" + description).trim();
  try {
    const lines = fullText.split("\n").map((line) => line.trim()).filter((line) => line);
    if (lines.length > 0) {
      let theatreName = lines[0].split(/\s+/)[0] || "Screen-1";
      if (validTheaterNames.length > 0) {
        const normalizedTheaterName = theatreName.toLowerCase().trim();
        const matchedTheater = validTheaterNames.find(
          (t) => t.toLowerCase().trim() === normalizedTheaterName
        );
        if (!matchedTheater) {
          console.log(`Skipping event - theater name "${theatreName}" not found in valid theaters: ${validTheaterNames.join(", ")}`);
          return null;
        }
        theatreName = matchedTheater;
      }
      let customerName = "Walk-in";
      let guests = 2;
      let phone;
      let hasInvalidPhone = false;
      let cashAmount = 0;
      let upiAmount = 0;
      let pending = 0;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const guestMatch = line.match(/(\d+)\s*guests?/i);
        if (guestMatch) {
          guests = parseInt(guestMatch[1], 10);
        }
        let phoneMatch = line.match(/(?:^|\W)([\d\s\-\+\(\)]{7,20})(?:$|\W)/);
        if (!phoneMatch) {
          phoneMatch = line.match(/(\d{7,15})/);
        }
        if (phoneMatch) {
          let rawPhone = phoneMatch[1];
          let cleanedPhone = rawPhone.replace(/[^0-9+]/g, "");
          if (cleanedPhone.startsWith("+91")) {
            cleanedPhone = cleanedPhone.substring(3);
          } else if (cleanedPhone.startsWith("91") && cleanedPhone.length >= 12) {
            cleanedPhone = cleanedPhone.substring(2);
          }
          cleanedPhone = cleanedPhone.replace(/^0+/, "");
          if (cleanedPhone.length >= 10) {
            cleanedPhone = cleanedPhone.slice(-10);
          }
          if (cleanedPhone.length === 10 && /^\d{10}$/.test(cleanedPhone)) {
            phone = cleanedPhone;
            console.log(`Phone number parsed successfully: ${rawPhone} -> ${phone}`);
          } else {
            console.log(`Invalid phone number after parsing: ${rawPhone} -> ${cleanedPhone}`);
            if (cleanedPhone.length < 10) {
              console.log(`\u274C that particular booking has uneven phonennumber pls chek that`);
            }
            phone = void 0;
            hasInvalidPhone = true;
          }
        }
        if (line.toLowerCase().includes("booking:")) {
          const bookingMatch = line.match(/booking:\s*(.+?)(?:\s+paid\s*[::]|$)/i);
          if (bookingMatch) {
            customerName = bookingMatch[1].trim();
          }
        }
        const bookingPaidMatch = line.match(/booking:\s*(.+?)\s+paid:/i);
        if (bookingPaidMatch) {
          customerName = bookingPaidMatch[1].trim();
        }
        const inlinePaymentMatch = line.match(/^(.+?)\s+paid\s*[:\s]\s*(\d+(?:\.\d+)?)\s*(?:cash)?(?:[,\s]*pending\s*[:\s]\s*(\d+(?:\.\d+)?))?/i);
        if (inlinePaymentMatch) {
          const [, name, paidAmount, pendingAmount] = inlinePaymentMatch;
          if (name && name.trim().length > 1 && customerName === "Walk-in") {
            customerName = name.trim();
          }
          const paid = parseFloat(paidAmount);
          if (line.toLowerCase().includes("cash")) {
            cashAmount = paid;
          } else {
            upiAmount = paid;
          }
          if (pendingAmount) {
            pending = parseFloat(pendingAmount);
          }
        } else {
          const cashMatch = line.match(/paid:\s*(\d+(?:\.\d+)?)\s*cash/i);
          if (cashMatch) {
            cashAmount = parseFloat(cashMatch[1]);
          }
          const upiMatch = line.match(/paid:\s*(\d+(?:\.\d+)?)(?!\s*cash)/i);
          if (upiMatch && !cashMatch) {
            upiAmount = parseFloat(upiMatch[1]);
          }
          const pendingMatch = line.match(/pending\s*:\s*(\d+(?:\.\d+)?)/i);
          if (pendingMatch) {
            pending = parseFloat(pendingMatch[1]);
          }
        }
        if (line.toLowerCase().includes("paid") && customerName === "Walk-in") {
          for (let j = Math.max(0, i - 2); j < i; j++) {
            const prevLine = lines[j];
            if (!prevLine.toLowerCase().includes("booking:") && !prevLine.match(/\d+\s*guests?/i) && !prevLine.match(/\d{10}/) && prevLine.length > 2) {
              customerName = prevLine.trim();
              break;
            }
          }
        }
      }
      const totalAmount = cashAmount + upiAmount + pending;
      if (totalAmount > 0 || guests > 0 || customerName !== "Walk-in") {
        const result = {
          theatreName,
          customerName,
          guests,
          phone,
          hasInvalidPhone,
          cashAmount,
          upiAmount,
          totalAmount,
          pending
        };
        return result;
      }
    }
    const fallbackMatch = summary.match(/^(.+?)\s*-\s*(\d+)\s*guests?\s*-\s*(.+?)(?:\s*\(([\d\s\-\+]+)\))?$/i);
    if (fallbackMatch) {
      const [, theatre, guestCount, name, phoneStr] = fallbackMatch;
      let phone = void 0;
      let hasInvalidPhone = false;
      if (phoneStr) {
        let cleanedPhone = phoneStr.replace(/[^0-9+]/g, "");
        if (cleanedPhone.startsWith("+91")) {
          cleanedPhone = cleanedPhone.substring(3);
        } else if (cleanedPhone.startsWith("91") && cleanedPhone.length >= 12) {
          cleanedPhone = cleanedPhone.substring(2);
        }
        cleanedPhone = cleanedPhone.replace(/^0+/, "");
        if (cleanedPhone.length >= 10) {
          cleanedPhone = cleanedPhone.slice(-10);
        }
        if (cleanedPhone.length === 10 && /^\d{10}$/.test(cleanedPhone)) {
          phone = cleanedPhone;
          console.log(`Fallback phone number parsed successfully: ${phoneStr} -> ${phone}`);
        } else {
          console.log(`Invalid fallback phone number: ${phoneStr} -> ${cleanedPhone}`);
          if (cleanedPhone.length < 10) {
            console.log(`\u274C that particular booking has uneven phonennumber pls chek that`);
          }
          phone = void 0;
          hasInvalidPhone = true;
        }
      }
      return {
        theatreName: theatre.trim(),
        customerName: name.trim(),
        guests: parseInt(guestCount, 10),
        phone: phone && phone.length === 10 ? phone : void 0,
        hasInvalidPhone,
        cashAmount: 0,
        upiAmount: 0,
        totalAmount: 0,
        pending: 0
      };
    }
    return null;
  } catch (error) {
    console.error("Error parsing event to booking:", error);
    return null;
  }
}
function computeBookingDateTime(startTime, endTime) {
  const start = new Date(startTime);
  const end = new Date(endTime);
  const pad = (n) => String(n).padStart(2, "0");
  const bookingDate = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`;
  const timeSlot = `${pad(start.getHours())}:${pad(start.getMinutes())}-${pad(end.getHours())}:${pad(end.getMinutes())}`;
  return { bookingDate, timeSlot };
}
async function isSyncEnabled() {
  try {
    const config = await storage.getConfig();
    return config.integrationSettings?.calendarSyncEnabled !== false;
  } catch (error) {
    console.error("Error checking sync settings:", error);
    return true;
  }
}
async function getSyncWindowDays() {
  try {
    const config = await storage.getConfig();
    return config.integrationSettings?.syncWindowDays || 30;
  } catch (error) {
    console.error("Error getting sync window:", error);
    return 30;
  }
}
function testEventParsing() {
  const testCases = [
    // Detailed multiline format
    {
      summary: "Screen-1 - 4 guests",
      description: "Booking: John Doe\nPaid: 500 cash\nPaid: 200\npending: 100\n9876543210",
      expected: {
        theatreName: "Screen-1",
        customerName: "John Doe",
        guests: 4,
        phone: "9876543210",
        cashAmount: 500,
        upiAmount: 200,
        totalAmount: 800,
        pending: 100
      }
    },
    // Simple fallback format
    {
      summary: "Theatre-2 - 6 guests - Jane Smith (98765-43210)",
      description: "",
      expected: {
        theatreName: "Theatre-2",
        customerName: "Jane Smith",
        guests: 6,
        phone: "9876543210",
        cashAmount: 0,
        upiAmount: 0,
        totalAmount: 0,
        pending: 0
      }
    },
    // Multiline with name near paid
    {
      summary: "Screen-3",
      description: "8 guests\nAlex Johnson\nPaid: 1200",
      expected: {
        theatreName: "Screen-3",
        customerName: "Alex Johnson",
        guests: 8,
        phone: void 0,
        cashAmount: 0,
        upiAmount: 1200,
        totalAmount: 1200,
        pending: 0
      }
    },
    // Inline payment format with pending
    {
      summary: "DREAM",
      description: "2 guests\nBhavana Paid :750.00,pending:429\n7619447949",
      expected: {
        theatreName: "DREAM",
        customerName: "Bhavana",
        guests: 2,
        phone: "7619447949",
        cashAmount: 0,
        upiAmount: 750,
        totalAmount: 1179,
        pending: 429
      }
    },
    // COSMOS Booking format with Akhil
    {
      summary: "COSMOS",
      description: "2 guests\nCOSMOS Booking: Akhil Paid: 750.00, pending : 1019\n+91 861-8475181",
      expected: {
        theatreName: "COSMOS",
        customerName: "Akhil",
        guests: 2,
        phone: "8618475181",
        cashAmount: 0,
        upiAmount: 750,
        totalAmount: 1769,
        pending: 1019
      }
    },
    // Test case for the problematic phone number
    {
      summary: "TEST",
      description: "1 guest\nTest User\n+91 0962050-9390",
      expected: {
        theatreName: "TEST",
        customerName: "Test User",
        guests: 1,
        phone: "9620509390",
        cashAmount: 0,
        upiAmount: 0,
        totalAmount: 0,
        pending: 0
      }
    }
  ];
  console.log("\n=== Testing Calendar Event Parsing ===");
  let passed = 0;
  let failed = 0;
  for (let i = 0; i < testCases.length; i++) {
    const testCase = testCases[i];
    const result = parseEventToBooking(testCase.summary, testCase.description, ["DREAM", "COSMOS", "Screen-1", "Screen-2", "Screen-3", "Theatre-2"]);
    console.log(`
Test Case ${i + 1}:`);
    console.log("Input:", { summary: testCase.summary, description: testCase.description });
    console.log("Expected:", testCase.expected);
    console.log("Result:", result);
    if (result) {
      const isMatch = result.theatreName === testCase.expected.theatreName && result.customerName === testCase.expected.customerName && result.guests === testCase.expected.guests && result.phone === testCase.expected.phone && Math.abs(result.cashAmount - testCase.expected.cashAmount) < 0.01 && Math.abs(result.upiAmount - testCase.expected.upiAmount) < 0.01 && Math.abs(result.totalAmount - testCase.expected.totalAmount) < 0.01 && Math.abs(result.pending - testCase.expected.pending) < 0.01;
      if (isMatch) {
        console.log("\u2705 PASSED");
        passed++;
      } else {
        console.log("\u274C FAILED");
        failed++;
      }
    } else {
      console.log("\u274C FAILED - No result returned");
      failed++;
    }
  }
  console.log(`
=== Test Results: ${passed}/${testCases.length} passed ===
`);
  return { passed, failed, total: testCases.length };
}
async function syncGoogleCalendarToBookings(options = {}) {
  console.log("Starting Google Calendar sync with options:", options);
  if (!await isSyncEnabled()) {
    return {
      ok: false,
      message: "Calendar sync is disabled in integration settings",
      scanned: 0,
      created: 0,
      updated: 0
    };
  }
  const calendar = await getCalendarClient();
  if (!calendar) {
    throw new Error("Google Calendar client not available. Please authorize the application first.");
  }
  let validTheaterNames = [];
  try {
    const config = await storage.getConfig();
    validTheaterNames = config.theatres || [];
    console.log("Valid theater names for validation:", validTheaterNames);
  } catch (error) {
    console.error("Error fetching theater configuration:", error);
  }
  const today = /* @__PURE__ */ new Date();
  const syncWindowDays = await getSyncWindowDays();
  const endDate = new Date(today);
  endDate.setDate(today.getDate() + syncWindowDays);
  const timeMin = options.timeMin || today.toISOString();
  const timeMax = options.timeMax || endDate.toISOString();
  const calendarId = options.calendarId || "primary";
  console.log(`Fetching events from ${timeMin} to ${timeMax} for calendar ${calendarId}`);
  try {
    const response = await calendar.events.list({
      calendarId,
      timeMin,
      timeMax,
      singleEvents: true,
      orderBy: "startTime",
      maxResults: 2500
      // Reasonable limit
    });
    const events = response.data.items || [];
    console.log(`Found ${events.length} events in calendar`);
    let scanned = 0;
    let created = 0;
    let updated = 0;
    for (const event of events) {
      if (!event.start?.dateTime || !event.end?.dateTime) {
        continue;
      }
      scanned++;
      const summary = event.summary || "";
      const description = event.description || "";
      const bookingData = parseEventToBooking(summary, description, validTheaterNames);
      if (!bookingData) {
        console.log(`Skipping event "${summary}" - could not parse as booking or invalid theater name`);
        continue;
      }
      if (bookingData.phone && !/^\d{10}$/.test(bookingData.phone) || bookingData.hasInvalidPhone) {
        console.log(`\u274C Skipping event "${summary}" - invalid phone number format`);
        console.log(`   Original description: ${description}`);
        if (bookingData.hasInvalidPhone) {
          console.log(`\u274C that particular booking has uneven phonennumber pls chek that`);
        }
        console.log(`   Please update the phone number in your calendar event to a valid 10-digit format`);
        continue;
      }
      if (bookingData.phone) {
        console.log(`\u2705 Phone parsed successfully: ${bookingData.phone}`);
      }
      const { bookingDate, timeSlot } = computeBookingDateTime(event.start.dateTime, event.end.dateTime);
      console.log(`Processing event: ${summary} -> ${bookingData.theatreName}, ${bookingData.customerName}, ${bookingData.guests} guests`);
      let existingBooking = null;
      if (bookingData.phone) {
        existingBooking = await storage.getBookingByPhoneDateAndSlot(bookingData.phone, bookingDate, timeSlot);
      }
      if (existingBooking) {
        const updateData = { updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
        if (bookingData.totalAmount > 0) {
          updateData.totalAmount = bookingData.totalAmount;
          updateData.cashAmount = bookingData.cashAmount;
          updateData.upiAmount = bookingData.upiAmount;
        }
        if (bookingData.guests !== existingBooking.guests) {
          updateData.guests = bookingData.guests;
        }
        const isGenericName = !existingBooking.customerName || ["Walk-in", "Guest", "Customer"].includes(existingBooking.customerName.trim());
        if (isGenericName && bookingData.customerName !== "Walk-in") {
          updateData.customerName = bookingData.customerName;
        }
        if (!existingBooking.phoneNumber && bookingData.phone) {
          updateData.phoneNumber = bookingData.phone;
        }
        if (bookingData.theatreName !== existingBooking.theatreName) {
          updateData.theatreName = bookingData.theatreName;
        }
        if (Object.keys(updateData).length > 1) {
          await storage.updateBooking(existingBooking.id, updateData);
          updated++;
          console.log(`Updated booking ${existingBooking.id} for ${bookingData.customerName}`);
        }
      } else {
        const newBooking = await storage.createBooking({
          theatreName: bookingData.theatreName,
          timeSlot,
          guests: bookingData.guests,
          customerName: bookingData.customerName,
          phoneNumber: bookingData.phone || null,
          totalAmount: bookingData.totalAmount,
          cashAmount: bookingData.cashAmount,
          upiAmount: bookingData.upiAmount,
          snacksAmount: 0,
          snacksCash: 0,
          snacksUpi: 0,
          bookingDate,
          isEighteenPlus: true,
          visited: true,
          repeatCount: 0,
          createdBy: null
          // System-generated
        });
        created++;
        console.log(`Created new booking ${newBooking.id} for ${bookingData.customerName}`);
      }
    }
    console.log(`Sync completed: scanned ${scanned}, created ${created}, updated ${updated}`);
    return {
      ok: true,
      scanned,
      created,
      updated,
      message: `Sync completed successfully`
    };
  } catch (error) {
    console.error("Error during calendar sync:", error);
    throw error;
  }
}
var init_calendar_sync = __esm({
  "server/calendar-sync.ts"() {
    "use strict";
    init_google();
    init_storage();
  }
});

// server/routes.ts
var routes_exports = {};
__export(routes_exports, {
  registerRoutes: () => registerRoutes,
  registerWebhookRoutes: () => registerWebhookRoutes
});
import { createServer } from "http";
import session2 from "express-session";
import bcrypt2 from "bcryptjs";
function registerWebhookRoutes(app2) {
  app2.get("/api/webhooks/booking", async (req, res) => {
    try {
      const { code } = req.query;
      if (!code) {
        return res.status(400).json({ message: "Missing authorization code" });
      }
      console.log("Received Google OAuth callback with code");
      const { exchangeCodeForTokens: exchangeCodeForTokens2 } = await Promise.resolve().then(() => (init_google(), google_exports));
      const tokens = await exchangeCodeForTokens2(code);
      res.json({
        ok: true,
        message: "Google Calendar authorization successful",
        redirectUrl: process.env.PUBLIC_BASE_URL + "/bookings?calendar_connected=true"
      });
    } catch (error) {
      console.error("Google OAuth callback error:", error);
      res.status(500).json({
        ok: false,
        message: "Failed to authorize with Google Calendar",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });
  app2.post("/api/webhooks/booking", async (req, res) => {
    try {
      const body = req.body || {};
      const startIso = body.startTime;
      const endIso = body.endTime;
      if (!startIso || !endIso) return res.status(400).json({ message: "startTime and endTime required" });
      const pad = (n) => String(n).padStart(2, "0");
      const start = new Date(startIso);
      const end = new Date(endIso);
      const bookingDate = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`;
      const timeSlot = `${pad(start.getHours())}:${pad(start.getMinutes())}-${pad(end.getHours())}:${pad(end.getMinutes())}`;
      let theatreName = body.theatreName || "Screen-1";
      let guests = typeof body.guests === "number" ? body.guests : 2;
      let customerName = body.customerName || "Walk-in";
      let phoneNumber = body.phoneNumber || void 0;
      if (body.title && !body.theatreName) {
        try {
          const parts = String(body.title).split(" - ").map((s) => s.trim());
          if (parts[0]) theatreName = parts[0];
          if (parts[1] && /\d+/.test(parts[1])) guests = parseInt(parts[1].match(/\d+/)[0], 10);
          if (parts[2] && !body.customerName) {
            customerName = parts[2].replace(/\((.*?)\)/, (m, p1) => {
              phoneNumber = phoneNumber || p1;
              return "".trim();
            }).trim();
          }
        } catch {
        }
      }
      if (phoneNumber) {
        const exists = await storage.getBookingByPhoneDateAndSlot(phoneNumber, bookingDate, timeSlot);
        if (exists) return res.json({ ok: true, deduped: true, bookingId: exists.id });
      }
      const booking = await storage.createBooking({
        theatreName,
        timeSlot,
        guests,
        customerName,
        phoneNumber,
        totalAmount: 0,
        cashAmount: 0,
        upiAmount: 0,
        snacksAmount: 0,
        snacksCash: 0,
        snacksUpi: 0,
        bookingDate,
        isEighteenPlus: true,
        visited: true,
        repeatCount: 0,
        createdBy: null
      });
      res.json({ ok: true, booking });
    } catch (e) {
      console.error("booking webhook error", e);
      res.status(500).json({ ok: false });
    }
  });
}
async function registerRoutes(app2) {
  const sendWebhookNotification = async (type, data) => {
    console.log(`Webhook notification: ${type}`, data);
  };
  app2.set("trust proxy", 1);
  const cookieSecure = process.env.COOKIE_SECURE === "true" || process.env.NODE_ENV === "production" && String(process.env.PUBLIC_BASE_URL || "").startsWith("https://");
  let sessionConfig = {
    secret: process.env.SESSION_SECRET || "rosae-dev-secret",
    resave: false,
    saveUninitialized: false,
    proxy: true,
    // hint express-session we're behind a proxy
    cookie: {
      httpOnly: true,
      secure: cookieSecure,
      // configurable secure flag
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1e3
      // 24 hours
    }
  };
  if (process.env.DATABASE_URL && process.env.NODE_ENV === "production") {
    try {
      const ConnectPgSimple = __require("connect-pg-simple")(session2);
      const { Pool } = __require("pg");
      const pool = new Pool({ connectionString: process.env.DATABASE_URL });
      sessionConfig.store = new ConnectPgSimple({ pool });
      console.log("Using PostgreSQL session store for production");
    } catch (error) {
      console.warn("Failed to set up PostgreSQL session store, using default:", error.message);
    }
  }
  app2.use(session2(sessionConfig));
  app2.get("/api/direct-login", async (req, res) => {
    try {
      const adminUser = {
        id: "admin-001",
        email: "admin@rosae.com",
        firstName: "Admin",
        lastName: "User",
        profileImageUrl: null,
        role: "admin"
      };
      try {
        console.log("Creating user in database:", adminUser);
        const db2 = (init_db(), __toCommonJS(db_exports)).db;
        await db2.execute(
          `
          INSERT OR REPLACE INTO users (id, email, first_name, last_name, profile_image_url, role, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `,
          [
            adminUser.id,
            adminUser.email,
            adminUser.firstName,
            adminUser.lastName,
            adminUser.profileImageUrl,
            adminUser.role
          ]
        );
        console.log("User created successfully via SQL");
      } catch (dbError) {
        console.error("Error creating user in database:", dbError);
      }
      req.session.user = {
        claims: {
          sub: adminUser.id,
          email: adminUser.email,
          first_name: adminUser.firstName,
          last_name: adminUser.lastName,
          profile_image_url: adminUser.profileImageUrl
        },
        access_token: "dev-token"
      };
      req.session.save((err) => {
        if (err) {
          console.error("Session save error:", err);
          return res.status(500).json({ message: "Session save failed" });
        }
        console.log("Session saved successfully:", req.session);
        res.json({
          success: true,
          message: "Logged in successfully",
          user: adminUser
        });
      });
    } catch (error) {
      console.error("Direct login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });
  app2.get("/api/auth/user", async (req, res) => {
    try {
      const sessionUser = req.session?.user;
      if (!sessionUser) {
        return res.status(401).json({ message: "Unauthorized - Please login" });
      }
      res.json({
        id: sessionUser.claims.sub,
        email: sessionUser.claims.email,
        firstName: sessionUser.claims.first_name,
        lastName: sessionUser.claims.last_name,
        profileImageUrl: sessionUser.claims.profile_image_url,
        role: "admin"
        // Default to admin for development
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });
  app2.post("/api/auth/login", async (req, res) => {
    try {
      console.log("Login attempt:", req.body);
      const { email, password } = req.body;
      if (!email || !password) {
        console.log("Missing email or password");
        return res.status(400).json({ message: "Email and password are required" });
      }
      console.log("Checking credentials:", { email, password });
      const finalizeLogin = async (user) => {
        req.session.user = {
          claims: {
            sub: user.id,
            email: user.email,
            first_name: user.firstName,
            last_name: user.lastName,
            profile_image_url: user.profileImageUrl || null,
            role: user.role || "employee"
          },
          access_token: "dev-token"
        };
        console.log("Session set:", req.session);
        return new Promise((resolve, reject) => {
          req.session.save((err) => {
            if (err) {
              console.error("Session save error:", err);
              reject(new Error("Failed to save session"));
            } else {
              console.log("Session saved successfully!");
              resolve();
            }
          });
        }).then(async () => {
          try {
            await storage.logLogin({
              userId: user.id,
              email: user.email,
              deviceType: req.headers["sec-ch-ua-platform"] || null,
              userAgent: req.headers["user-agent"],
              ipAddress: req.headers["x-forwarded-for"] || (req.socket.remoteAddress || null)
            });
          } catch (e) {
            console.error("Failed to log login event:", e);
          }
          return res.json(user);
        }).catch((error) => {
          console.error("Login session save failed:", error);
          return res.status(500).json({ message: "Failed to establish session" });
        });
      };
      if (email === "admin@rosae.com" && password === "Rosae@spaces") {
        console.log("Admin credentials valid");
        const user = {
          id: "admin-001",
          email: "admin@rosae.com",
          firstName: "Admin",
          lastName: "User",
          role: "admin"
        };
        try {
          await storage.upsertUser({
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            profileImageUrl: null,
            role: user.role,
            active: true
          });
          console.log("Admin user created/updated in database");
        } catch (dbError) {
          console.error("Error creating admin user in database:", dbError);
        }
        return await finalizeLogin(user);
      } else {
        try {
          console.log("=== EMPLOYEE LOGIN DEBUG ===");
          console.log("Email provided:", email);
          console.log("Password provided:", password);
          const user = await storage.getUserByEmail(email);
          console.log(
            "Database lookup result:",
            user ? {
              id: user.id,
              email: user.email,
              firstName: user.firstName,
              lastName: user.lastName,
              role: user.role,
              hasPasswordHash: !!user.passwordHash,
              passwordHashLength: user.passwordHash ? user.passwordHash.length : 0
            } : "User not found"
          );
          if (user && user.passwordHash) {
            console.log("Attempting password comparison...");
            const isValidPassword = await bcrypt2.compare(
              password,
              user.passwordHash
            );
            console.log("Password comparison result:", isValidPassword);
            if (isValidPassword) {
              console.log("\u2705 Employee login successful for:", user.email);
              return await finalizeLogin({
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                profileImageUrl: user.profileImageUrl,
                role: user.role
              });
            } else {
              console.log("\u274C Invalid password for employee:", user.email);
              res.status(401).json({ message: "Invalid credentials" });
            }
          } else {
            console.log("\u274C User not found or missing password hash");
            res.status(401).json({ message: "Invalid credentials" });
          }
        } catch (error) {
          console.error("\u274C Error during employee login:", error);
          res.status(401).json({ message: "Invalid credentials" });
        }
      }
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });
  app2.post("/api/auth/logout", async (req, res) => {
    try {
      const userId = req.session?.user?.claims?.sub;
      if (userId) {
        try {
          await storage.logLogout(userId);
        } catch (e) {
          console.error("Failed to log logout:", e);
        }
      }
    } catch {
    }
    req.session.destroy((err) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });
  app2.post("/api/auth/quick-signin", async (req, res) => {
    try {
      const { name, phone } = req.body || {};
      if (!phone || typeof phone !== "string") {
        return res.status(400).json({ message: "phone is required" });
      }
      global.__qs ||= /* @__PURE__ */ new Map();
      const key = `${req.ip}:${phone}`;
      const entry = global.__qs.get(key) || { count: 0, ts: Date.now() };
      if (Date.now() - entry.ts < 6e4 && entry.count >= 5) {
        return res.status(429).json({ message: "Too many attempts. Try again later." });
      }
      entry.count = Date.now() - entry.ts > 6e4 ? 1 : entry.count + 1;
      entry.ts = Date.now() - entry.ts > 6e4 ? Date.now() : entry.ts;
      global.__qs.set(key, entry);
      const bookings2 = await storage.getBookingsByPhoneNumber(phone);
      if (!bookings2?.length) {
        return res.status(404).json({ message: "No bookings found for this phone" });
      }
      req.session.user = {
        claims: {
          sub: `guest-${phone}`,
          email: `${phone}@guest.local`,
          first_name: name || "Guest",
          last_name: "",
          profile_image_url: null
        },
        access_token: "guest-token"
      };
      res.json({ bookings: bookings2 });
    } catch (e) {
      console.error("quick-signin error", e);
      res.status(500).json({ message: "Failed to quick sign-in" });
    }
  });
  app2.get("/api/debug/session", async (req, res) => {
    const sessionUser = req.session?.user;
    res.json({
      hasSession: !!sessionUser,
      sessionData: sessionUser ? {
        email: sessionUser.claims?.email,
        role: sessionUser.claims?.role,
        sub: sessionUser.claims?.sub
      } : null
    });
  });
  app2.post("/api/integrations/reviews-webhook", async (req, res) => {
    try {
      const { type, data } = req.body || {};
      if (type === "review.submitted" && data?.bookingId) {
        await storage.updateBooking(data.bookingId, { reviewFlag: true, updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
      }
      res.json({ ok: true });
    } catch (e) {
      console.error("reviews webhook error", e);
      res.status(500).json({ ok: false });
    }
  });
  app2.post("/api/admin/clear-data", async (req, res) => {
    try {
      const sessionUser = req.session?.user;
      const email = sessionUser?.claims?.email;
      if (!email || email !== "admin@rosae.com") {
        return res.status(403).json({ message: "Forbidden" });
      }
      const result = await storage.clearAllDataExceptUsersAndConfig();
      res.json(result);
    } catch (e) {
      console.error("clear-data error", e);
      res.status(500).json({ message: "Failed to clear data" });
    }
  });
  app2.get("/api/reviews/config", async (req, res) => {
    try {
      res.set("Cache-Control", "no-store");
      const get = (k) => process.env?.[k];
      let reviewOverride = get("REVIEW_OVERRIDE") || get("GOOGLE_REVIEW_URL") || get("REVIEW_URL") || void 0;
      let placeId = get("PLACE_ID") || get("GOOGLE_PLACE_ID") || void 0;
      console.log(`[reviews/config] env reviewOverride=${reviewOverride || "<undefined>"} placeId=${placeId || "<undefined>"}`);
      if (!reviewOverride && !placeId) {
        try {
          const { fileURLToPath: fileURLToPath2 } = await import("url");
          const path4 = await import("path");
          const fs3 = await import("fs");
          const cwdEnv = path4.resolve(process.cwd(), ".env");
          const here = fileURLToPath2(import.meta.url);
          const hereDir = path4.dirname(here);
          const distEnv = path4.resolve(hereDir, "..", ".env");
          const candidates = [cwdEnv, distEnv];
          console.log(`[reviews/config] probing .env candidates: ${candidates.join(", ")}`);
          for (const p of candidates) {
            if (fs3.existsSync(p)) {
              console.log(`[reviews/config] reading env from: ${p}`);
              const content = await fs3.promises.readFile(p, "utf-8");
              for (const line of content.split(/\r?\n/)) {
                const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+)\s*$/);
                if (m) {
                  const key = m[1];
                  const val = m[2].replace(/^['\"]|['\"]$/g, "");
                  if ((key === "REVIEW_OVERRIDE" || key === "GOOGLE_REVIEW_URL" || key === "REVIEW_URL") && !reviewOverride) reviewOverride = val;
                  if ((key === "PLACE_ID" || key === "GOOGLE_PLACE_ID") && !placeId) placeId = val;
                }
              }
              if (reviewOverride || placeId) break;
            }
          }
        } catch (e) {
          console.log("[reviews/config] fallback .env read failed", e);
        }
      }
      const reviewUrl = reviewOverride ? reviewOverride : placeId ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}` : null;
      console.log(`[reviews/config] resolved reviewUrl=${reviewUrl || "<null>"}`);
      return res.json({ reviewUrl });
    } catch (e) {
      res.set("Cache-Control", "no-store");
      console.log("[reviews/config] error", e);
      return res.json({ reviewUrl: null });
    }
  });
  app2.post("/api/reviews/request", async (req, res) => {
    try {
      const { bookingId } = req.body || {};
      if (!bookingId) return res.status(400).json({ message: "bookingId is required" });
      const booking = await storage.getBookingById(bookingId);
      if (!booking) return res.status(404).json({ message: "Booking not found" });
      const review = await storage.createReviewRequest({ bookingId, name: booking.customerName, phone: booking.phoneNumber });
      const base = process.env.PUBLIC_BASE_URL || req.protocol + "://" + req.get("host");
      const get = (k) => process.env?.[k];
      const reviewOverride = get("REVIEW_OVERRIDE") || get("GOOGLE_REVIEW_URL") || get("REVIEW_URL") || void 0;
      const placeId = get("PLACE_ID") || get("GOOGLE_PLACE_ID") || void 0;
      const reviewUrl = reviewOverride ? reviewOverride : placeId ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}` : `${base}/reviews?token=${encodeURIComponent(review.token)}`;
      return res.json({ token: review.token, reviewUrl, review });
    } catch (e) {
      console.error("reviews/request error", e);
      return res.status(500).json({ message: "Failed to create review request" });
    }
  });
  app2.post("/api/reviews/confirm", async (req, res) => {
    try {
      const { token, note } = req.body || {};
      if (!token) return res.status(400).json({ message: "token is required" });
      const t = String(token).trim().replace(/^['"]|['"]$/g, "");
      const review = await storage.getReviewByToken(t);
      if (!review) return res.status(404).json({ message: "Invalid token" });
      const requestedAt = new Date(review.requestedAt || Date.now());
      if (Date.now() - requestedAt.getTime() > 72 * 60 * 60 * 1e3) {
        return res.status(410).json({ message: "Token expired" });
      }
      const updated = await storage.markReviewSubmitted(t, { note });
      if (review.bookingId) {
        await storage.updateBooking(review.bookingId, { reviewFlag: true, updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
      }
      try {
        console.log("event: review.submitted", { reviewId: updated?.id, bookingId: review.bookingId });
        const webhook = process.env.REVIEWS_WEBHOOK_URL;
        if (webhook) {
          fetch(webhook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "review.submitted", data: { reviewId: updated?.id, bookingId: review.bookingId } }) }).catch(() => {
          });
        }
      } catch {
      }
      return res.json({ success: true });
    } catch (e) {
      console.error("reviews/confirm error", e);
      return res.status(500).json({ message: "Failed to confirm review" });
    }
  });
  app2.get("/api/auth/status", async (req, res) => {
    const sessionUser = req.session?.user;
    console.log("=== Auth Status Debug ===");
    console.log("Session ID:", req.session?.id);
    console.log("Session exists:", !!req.session);
    console.log("Session user exists:", !!sessionUser);
    console.log("Cookies received:", req.headers.cookie);
    if (sessionUser) {
      console.log("Session user claims:", sessionUser.claims);
    }
    console.log("========================");
    if (sessionUser && sessionUser.claims) {
      try {
        let user = null;
        if (sessionUser.claims.sub) {
          user = await storage.getUser(sessionUser.claims.sub);
        }
        if (!user && sessionUser.claims.email) {
          user = await storage.getUserByEmail(sessionUser.claims.email);
        }
        const userData = {
          id: sessionUser.claims.sub,
          email: sessionUser.claims.email,
          firstName: sessionUser.claims.first_name,
          lastName: sessionUser.claims.last_name,
          profileImageUrl: sessionUser.claims.profile_image_url,
          role: user?.role || (sessionUser.claims.email === "admin@rosae.com" || sessionUser.claims.email === "rosaeleisure@gmail.com" ? "admin" : "employee")
        };
        res.json({ authenticated: true, user: userData });
      } catch (error) {
        console.error("Error fetching user data:", error);
        const userData = {
          id: sessionUser.claims.sub,
          email: sessionUser.claims.email,
          firstName: sessionUser.claims.first_name,
          lastName: sessionUser.claims.last_name,
          profileImageUrl: sessionUser.claims.profile_image_url,
          role: sessionUser.claims.email === "admin@rosae.com" || sessionUser.claims.email === "rosaeleisure@gmail.com" ? "admin" : "employee"
        };
        res.json({ authenticated: true, user: userData });
      }
    } else {
      res.json({ authenticated: false });
    }
  });
  app2.get("/api/users", isAuthenticated, async (req, res) => {
    try {
      const currentUser = req.user;
      if (currentUser.claims.email !== "admin@rosae.com" && currentUser.claims.email !== "rosaeleisure@gmail.com") {
        return res.status(403).json({ message: "Only admins can view all users" });
      }
      const { page = "1", pageSize = "20", email, role, active } = req.query;
      const p = Number(page) || 1;
      const ps = Math.min(100, Number(pageSize) || 20);
      const result = await storage.listUsers({ page: p, pageSize: ps, email: email || void 0, role: role || void 0, active: active === void 0 ? void 0 : active === "true" });
      res.json(result);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });
  app2.patch("/api/users/:id", isAuthenticated, async (req, res) => {
    try {
      const currentUser = req.user;
      if (currentUser.claims.email !== "admin@rosae.com") {
        return res.status(403).json({ message: "Only admins can update users" });
      }
      const { id } = req.params;
      const update = req.body || {};
      if (update.email && update.email !== "admin@rosae.com") {
        const existing = await storage.getUserByEmail(update.email);
        if (existing && existing.id !== id) {
          return res.status(400).json({ message: "Email already in use" });
        }
      }
      if (update.role && !["admin", "employee"].includes(update.role)) {
        return res.status(400).json({ message: "Invalid role" });
      }
      const saved = await storage.updateUser(id, update);
      res.json(saved);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });
  app2.delete("/api/users/:id", isAuthenticated, async (req, res) => {
    try {
      const currentUser = req.user;
      if (currentUser.claims.email !== "admin@rosae.com") {
        return res.status(403).json({ message: "Only admins can delete users" });
      }
      const { id } = req.params;
      if (id === "admin-001") return res.status(400).json({ message: "Cannot delete primary admin" });
      await storage.deactivateUser(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });
  app2.get("/api/notifications", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user.claims.sub;
      const rows = await storage.listNotifications(userId);
      res.json(rows);
    } catch (error) {
      console.error("Error listing notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });
  app2.patch("/api/notifications/:id/read", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const { isRead } = req.body || {};
      const result = await storage.markNotificationRead(id, Boolean(isRead));
      res.json(result);
    } catch (error) {
      console.error("Error updating notification:", error);
      res.status(500).json({ message: "Failed to update notification" });
    }
  });
  app2.get("/api/login-tracker", isAuthenticated, async (req, res) => {
    try {
      const currentUser = req.user;
      const isAdmin = currentUser.claims.email === "admin@rosae.com";
      let { startDate, endDate, userId, email, page, pageSize } = req.query;
      if (!isAdmin) {
        userId = currentUser.claims.sub;
        email = currentUser.claims.email;
      }
      const result = await storage.listLogins({ startDate, endDate, userId, email, page: page ? Number(page) : 1, pageSize: pageSize ? Number(pageSize) : 20 });
      res.json(result);
    } catch (error) {
      console.error("Error fetching login tracker:", error);
      res.status(500).json({ message: "Failed to fetch login tracker" });
    }
  });
  app2.post("/api/users", isAuthenticated, async (req, res) => {
    try {
      const currentUser = req.user;
      if (currentUser.claims.email !== "admin@rosae.com") {
        return res.status(403).json({ message: "Only admins can create users" });
      }
      const {
        email,
        password,
        firstName,
        lastName,
        role = "employee"
      } = req.body;
      if (!email || !password || !firstName || !lastName) {
        return res.status(400).json({
          message: "Email, password, first name, and last name are required"
        });
      }
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "User with this email already exists" });
      }
      const newUser = await storage.createUser({
        email,
        password,
        firstName,
        lastName,
        role
      });
      res.status(201).json(newUser);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });
  app2.get("/api/admin/users", isAuthenticated, async (req, res) => {
    try {
      const currentUser = req.user;
      if (currentUser.claims.email !== "admin@rosae.com") {
        return res.status(403).json({ message: "Only admins can access admin panel" });
      }
      const users2 = await storage.getAllUsers();
      res.json(users2);
    } catch (error) {
      console.error("Error fetching admin users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });
  app2.patch(
    "/api/admin/users/:userId/role",
    isAuthenticated,
    async (req, res) => {
      try {
        const currentUser = req.user;
        if (currentUser.claims.email !== "admin@rosae.com") {
          return res.status(403).json({ message: "Only admins can update user roles" });
        }
        const { userId } = req.params;
        const { role } = req.body;
        if (!role || !["admin", "employee"].includes(role)) {
          return res.status(400).json({ message: "Valid role is required" });
        }
        const updatedUser = await storage.updateUserRole(userId, role);
        res.json(updatedUser);
      } catch (error) {
        console.error("Error updating user role:", error);
        res.status(500).json({ message: "Failed to update user role" });
      }
    }
  );
  app2.get("/api/debug/users", async (req, res) => {
    try {
      const users2 = await storage.getAllUsers();
      console.log("=== DEBUG: All users in database ===");
      users2.forEach((user) => {
        console.log({
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          hasPassword: !!user.passwordHash,
          passwordLength: user.passwordHash ? user.passwordHash.length : 0
        });
      });
      res.json(users2);
    } catch (error) {
      console.error("Error fetching users for debug:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });
  app2.get("/api/config", async (req, res) => {
    try {
      const config = await storage.getConfig();
      res.json(config);
    } catch (error) {
      console.error("Error fetching config:", error);
      res.status(500).json({ message: "Failed to fetch configuration" });
    }
  });
  app2.post("/api/config", isAuthenticated, async (req, res) => {
    try {
      const currentUser = req.user;
      const userRole = await storage.getUser(currentUser.claims.sub);
      if (!userRole || userRole.role !== "admin" && currentUser.claims.email !== "admin@rosae.com") {
        return res.status(403).json({ message: "Only admins can update configuration" });
      }
      const { theatres, timeSlots, expenseCategories, expenseCreators, integrationSettings } = req.body;
      const userId = currentUser.claims.sub;
      const config = await storage.updateConfig(
        { theatres, timeSlots, expenseCategories, expenseCreators, integrationSettings },
        userId
      );
      res.json(config);
    } catch (error) {
      console.error("Error updating config:", error);
      res.status(500).json({ message: "Failed to update configuration" });
    }
  });
  app2.post("/api/calendar/sync", isAuthenticated, async (req, res) => {
    try {
      const { syncGoogleCalendarToBookings: syncGoogleCalendarToBookings2 } = await Promise.resolve().then(() => (init_calendar_sync(), calendar_sync_exports));
      const options = req.body || {};
      const result = await syncGoogleCalendarToBookings2(options);
      res.json(result);
    } catch (error) {
      console.error("Calendar sync error:", error);
      res.status(500).json({
        ok: false,
        message: "Failed to sync calendar",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });
  app2.post("/api/calendar/test-parsing", isAuthenticated, async (req, res) => {
    try {
      const { testEventParsing: testEventParsing2 } = await Promise.resolve().then(() => (init_calendar_sync(), calendar_sync_exports));
      const results = testEventParsing2();
      res.json({ ok: true, ...results });
    } catch (error) {
      console.error("Calendar parsing test error:", error);
      res.status(500).json({
        ok: false,
        message: "Failed to run parsing tests",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });
  app2.delete("/api/users/:userId", isAuthenticated, async (req, res) => {
    try {
      const currentUser = req.user;
      if (currentUser.claims.email !== "admin@rosae.com") {
        return res.status(403).json({ message: "Only admins can delete users" });
      }
      const { userId } = req.params;
      if (userId === "admin-001") {
        return res.status(400).json({ message: "Cannot delete the main administrator" });
      }
      await storage.deleteUser(userId);
      res.json({ message: "User deleted successfully" });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });
  app2.get("/api/bookings/search", isAuthenticated, async (req, res) => {
    try {
      const phone = String(req.query.phone || "").trim();
      if (!phone) return res.json([]);
      const rows = await storage.getBookingsByPhoneNumber(phone);
      res.json(rows);
    } catch (error) {
      console.error("Error searching bookings by phone:", error);
      res.status(500).json({ message: "Failed to search bookings" });
    }
  });
  app2.post("/api/bookings/:id/refund-request", isAuthenticated, async (req, res) => {
    try {
      const requesterId = req.user.claims.sub;
      const { id } = req.params;
      const { amount, reason } = req.body || {};
      if (typeof amount !== "number" || amount < 0.01 || !reason) {
        return res.status(400).json({ message: "amount (number) and reason are required" });
      }
      const booking = await storage.getBookingById(id);
      if (!booking) return res.status(404).json({ message: "Booking not found" });
      const created = await storage.createRefundRequest({ bookingId: id, amount, reason, requestedBy: requesterId });
      try {
        const admins = await storage.getAllUsers();
        for (const u of admins) {
          if (u.role === "admin") {
            await storage.createNotification({ userId: u.id, title: "Refund Request", body: `${booking.customerName} \u2022 \u20B9${amount} \u2022 ${reason}`, type: "refund", relatedType: "refund_request", relatedId: created.id });
          }
        }
      } catch {
      }
      res.status(201).json(created);
    } catch (error) {
      console.error("Error creating refund request:", error);
      res.status(500).json({ message: "Failed to create refund request" });
    }
  });
  app2.get("/api/refund-requests", isAuthenticated, async (req, res) => {
    try {
      const status = req.query.status || void 0;
      const rows = await storage.listRefundRequests({ status });
      res.json(rows);
    } catch (error) {
      console.error("Error listing refund requests:", error);
      res.status(500).json({ message: "Failed to list refund requests" });
    }
  });
  app2.patch("/api/refund-requests/:id/approve", isAuthenticated, async (req, res) => {
    try {
      const user = req.user;
      const isAdmin = user?.claims?.email === "admin@rosae.com" || user?.claims?.role === "admin";
      if (!isAdmin) return res.status(403).json({ message: "Only admins can approve refunds" });
      const { id } = req.params;
      const updated = await storage.approveRefundRequest(id, user.claims.sub);
      if (!updated) return res.status(404).json({ message: "Refund request not found" });
      res.json(updated);
    } catch (error) {
      console.error("Error approving refund request:", error);
      res.status(500).json({ message: "Failed to approve refund request" });
    }
  });
  app2.patch("/api/refund-requests/:id/reject", isAuthenticated, async (req, res) => {
    try {
      const user = req.user;
      const isAdmin = user?.claims?.email === "admin@rosae.com" || user?.claims?.role === "admin";
      if (!isAdmin) return res.status(403).json({ message: "Only admins can reject refunds" });
      const { id } = req.params;
      const updated = await storage.rejectRefundRequest(id, user.claims.sub);
      if (!updated) return res.status(404).json({ message: "Refund request not found" });
      res.json(updated);
    } catch (error) {
      console.error("Error rejecting refund request:", error);
      res.status(500).json({ message: "Failed to reject refund request" });
    }
  });
  app2.get("/api/daily-income", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, paymentType } = req.query;
      const rows = await storage.listDailyIncome({ startDate, endDate, paymentType });
      res.json(rows);
    } catch (error) {
      console.error("Error listing daily income:", error);
      res.status(500).json({ message: "Failed to list daily income" });
    }
  });
  app2.post("/api/daily-income", isAuthenticated, async (req, res) => {
    try {
      const row = await storage.createDailyIncome(req.body);
      res.status(201).json(row);
    } catch (error) {
      console.error("Error creating daily income:", error);
      res.status(500).json({ message: "Failed to create daily income" });
    }
  });
  app2.put("/api/daily-income/:id", isAuthenticated, async (req, res) => {
    try {
      const updated = await storage.updateDailyIncome(req.params.id, req.body);
      res.json(updated);
    } catch (error) {
      console.error("Error updating daily income:", error);
      res.status(500).json({ message: "Failed to update daily income" });
    }
  });
  app2.delete("/api/daily-income/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteDailyIncome(req.params.id);
      res.json({ ok: true });
    } catch (error) {
      console.error("Error deleting daily income:", error);
      res.status(500).json({ message: "Failed to delete daily income" });
    }
  });
  app2.post("/api/daily-income/sync", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, mode } = req.body || {};
      const out = await storage.syncDailyIncomeFromBookings({ startDate, endDate, mode });
      res.json(out);
    } catch (error) {
      console.error("Error syncing daily income:", error);
      res.status(500).json({ message: "Failed to sync daily income" });
    }
  });
  app2.get("/api/bookings/find-duplicate", isAuthenticated, async (req, res) => {
    try {
      const { phone, date, timeSlot } = req.query;
      if (!phone || !date || !timeSlot) {
        return res.status(400).json({ error: "Missing required parameters" });
      }
      const booking = await storage.getBookingByPhoneDateAndSlot(String(phone), String(date), String(timeSlot));
      return res.json({ booking });
    } catch (error) {
      console.error("Error finding duplicate booking:", error);
      return res.status(500).json({ error: "Server error" });
    }
  });
  app2.post("/api/bookings", isAuthenticated, async (req, res) => {
    try {
      console.log("Session:", req.session);
      console.log("User from request:", req.user);
      const userId = req.user.claims.sub;
      console.log("User ID from session:", userId);
      console.log("Raw booking data:", req.body);
      const raw = req.body || {};
      const str = (v) => v === null || v === void 0 ? "" : String(v);
      const trim = (v) => str(v).trim();
      const isEmptyLike = (v) => {
        const s = trim(v).toLowerCase();
        return s === "" || s === "n/a" || s === "na" || s === "null" || s === "undefined" || s === "-" || s === "--";
      };
      const toNum = (v) => {
        const n = Number(str(v).replace(/[^0-9.\-]/g, ""));
        return isNaN(n) ? 0 : n;
      };
      const normalizeDate = (v) => {
        const s = trim(v);
        const m = s.match(/^([0-3]?\d)[-/]([0-1]?\d)[-/](\d{4})$/);
        if (m) {
          const dd = m[1].padStart(2, "0");
          const mm = m[2].padStart(2, "0");
          const yyyy = m[3];
          return `${yyyy}-${mm}-${dd}`;
        }
        return s;
      };
      const pre = {
        ...raw
      };
      if (isEmptyLike(pre.customerName)) pre.customerName = "Walk-in";
      if (pre.bookingDate) pre.bookingDate = normalizeDate(pre.bookingDate);
      if (pre.phoneNumber) {
        let phone = String(pre.phoneNumber).trim();
        let isValidPhone = true;
        if (phone.startsWith("+91")) {
          phone = phone.substring(3).trim();
        }
        if (phone.startsWith("0")) {
          phone = phone.substring(1);
        }
        phone = phone.replace(/[\s\-\(\)\.]/g, "");
        if (!/^\d{10}$/.test(phone)) {
          isValidPhone = false;
          phone = "";
        }
        pre.phoneNumber = phone || null;
        if (String(pre.phoneNumber).trim() && !isValidPhone) {
          return res.status(400).json({
            message: "Invalid phone number format in CSV import",
            details: "Phone numbers must be exactly 10 digits after removing spaces and special characters",
            suggestion: "Please check the phone number column in your CSV file"
          });
        }
      }
      if (pre.guests !== void 0) pre.guests = toNum(pre.guests);
      if (pre.totalAmount !== void 0) pre.totalAmount = toNum(pre.totalAmount);
      if (pre.cashAmount !== void 0) pre.cashAmount = toNum(pre.cashAmount);
      if (pre.upiAmount !== void 0) pre.upiAmount = toNum(pre.upiAmount);
      if (pre.snacksAmount !== void 0) pre.snacksAmount = toNum(pre.snacksAmount);
      if (pre.snacksCash !== void 0) pre.snacksCash = toNum(pre.snacksCash);
      if (pre.snacksUpi !== void 0) pre.snacksUpi = toNum(pre.snacksUpi);
      if ((!pre.totalAmount || pre.totalAmount === 0) && (pre.cashAmount || pre.upiAmount)) {
        pre.totalAmount = toNum(pre.cashAmount) + toNum(pre.upiAmount);
      }
      const bookingData = insertBookingSchema.parse(pre);
      console.log("Parsed booking data:", bookingData);
      let repeatCount = 0;
      if (bookingData.phoneNumber) {
        try {
          const existingBookings = await storage.getBookingsByPhoneNumber(
            bookingData.phoneNumber
          );
          repeatCount = existingBookings.length;
          console.log(
            `Found ${repeatCount} existing bookings for phone number: ${bookingData.phoneNumber}`
          );
        } catch (error) {
          console.warn("Error counting repeat bookings:", error);
        }
      }
      const bookingDataWithRepeat = {
        ...bookingData,
        repeatCount
      };
      const totalPaid = bookingData.cashAmount + bookingData.upiAmount;
      const snacksPaid = (bookingData.snacksCash || 0) + (bookingData.snacksUpi || 0);
      if (Math.abs(totalPaid - bookingData.totalAmount) > 0.01) {
        return res.status(400).json({ message: "Cash + UPI must equal total amount" });
      }
      const snacksAmount = bookingData.snacksAmount || 0;
      const snacksDiff = Math.abs(snacksPaid - snacksAmount);
      if (snacksAmount > 0 && snacksDiff > 0.01) {
        return res.status(400).json({
          message: `Snacks cash + UPI must equal snacks amount (${snacksPaid.toFixed(2)} \u2260 ${snacksAmount.toFixed(2)})`,
          details: {
            snacksCash: bookingData.snacksCash || 0,
            snacksUpi: bookingData.snacksUpi || 0,
            snacksTotal: snacksPaid,
            expectedSnacksAmount: snacksAmount,
            difference: snacksDiff
          }
        });
      }
      console.log("Ensuring user exists in database:", userId);
      try {
        let existingUser2 = await storage.getUser(userId);
        if (!existingUser2) {
          await storage.upsertUser({
            id: userId,
            email: req.user.claims.email || "admin@rosae.com",
            firstName: req.user.claims.first_name || req.user.claims.firstName || "Admin",
            lastName: req.user.claims.last_name || req.user.claims.lastName || "User",
            profileImageUrl: req.user.claims.profile_image_url || req.user.claims.profileImageUrl || null,
            role: "admin"
          });
          console.log("User created successfully via storage API");
        } else {
          console.log("User already exists in database");
        }
      } catch (dbError) {
        console.error("Error creating user in database:", dbError);
        return res.status(500).json({ message: "Failed to create booking - user account issue" });
      }
      let creatorId = userId;
      const existingUser = await storage.getUser(userId);
      if (!existingUser) {
        const adminUsers = await storage.getAllUsers();
        const adminUser = adminUsers.find((user) => user.role === "admin");
        if (adminUser) {
          creatorId = adminUser.id;
          console.log("Using existing admin user as creator:", creatorId);
        } else {
          const defaultAdmin = {
            id: "admin-001",
            email: "admin@rosae.com",
            firstName: "Admin",
            lastName: "User",
            profileImageUrl: null,
            role: "admin"
          };
          const createdAdmin = await storage.upsertUser(defaultAdmin);
          creatorId = createdAdmin.id;
          console.log("Created default admin user as creator:", creatorId);
        }
      }
      const booking = await storage.createBooking({
        ...bookingDataWithRepeat,
        createdBy: creatorId
      });
      await storage.logActivity(
        creatorId,
        "CREATE",
        "BOOKING",
        booking.id,
        `Created booking for ${bookingData.theatreName}`
      );
      res.json(booking);
    } catch (error) {
      console.error("Error creating booking:", error);
      if (error.name === "ZodError") {
        const details = error.errors?.map((e) => `${e.path.join(".")}: ${e.message}`).join(", ");
        return res.status(400).json({ message: "Validation failed", details, errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create booking", details: error?.message });
    }
  });
  app2.post("/api/bookings/upsert", isAuthenticated, async (req, res) => {
    try {
      console.log("Upsert booking request:", req.body);
      const userId = req.user.claims.sub;
      const raw = req.body || {};
      const str = (v) => v === null || v === void 0 ? "" : String(v);
      const trim = (v) => str(v).trim();
      const isEmptyLike = (v) => {
        const s = trim(v).toLowerCase();
        return s === "" || s === "n/a" || s === "na" || s === "null" || s === "undefined" || s === "-" || s === "--";
      };
      const toNum = (v) => {
        const n = Number(str(v).replace(/[^0-9.\-]/g, ""));
        return isNaN(n) ? 0 : n;
      };
      const normalizeDate = (v) => {
        const s = trim(v);
        const m = s.match(/^([0-3]?\d)[-/]([0-1]?\d)[-/](\d{4})$/);
        if (m) {
          const dd = m[1].padStart(2, "0");
          const mm = m[2].padStart(2, "0");
          const yyyy = m[3];
          return `${yyyy}-${mm}-${dd}`;
        }
        return s;
      };
      const pre = {
        ...raw
      };
      const hasValidName = !isEmptyLike(pre.customerName);
      if (!hasValidName) {
        pre.customerName = "Walk-in";
      }
      if (pre.bookingDate) pre.bookingDate = normalizeDate(pre.bookingDate);
      if (pre.phoneNumber) {
        let phoneNumber = String(pre.phoneNumber).trim();
        let isValidPhone = true;
        if (phoneNumber.startsWith("+91")) {
          phoneNumber = phoneNumber.substring(3).trim();
        }
        if (phoneNumber.startsWith("0")) {
          phoneNumber = phoneNumber.substring(1);
        }
        phoneNumber = phoneNumber.replace(/[\s\-\(\)\.]/g, "");
        if (!/^\d{10}$/.test(phoneNumber)) {
          isValidPhone = false;
          phoneNumber = "";
        }
        pre.phoneNumber = phoneNumber || null;
        if (String(pre.phoneNumber).trim() && !isValidPhone) {
          let errorMessage = "Phone numbers must be exactly 10 digits after removing spaces and special characters";
          if (phoneNumber.length < 10) {
            errorMessage = "that particular booking has uneven phonennumber pls chek that";
          }
          return res.status(400).json({
            message: "Invalid phone number format in CSV import",
            details: errorMessage,
            suggestion: "Please check the phone number column in your CSV file"
          });
        }
      }
      if (pre.guests !== void 0) pre.guests = toNum(pre.guests);
      if (pre.totalAmount !== void 0) pre.totalAmount = toNum(pre.totalAmount);
      if (pre.cashAmount !== void 0) pre.cashAmount = toNum(pre.cashAmount);
      if (pre.upiAmount !== void 0) pre.upiAmount = toNum(pre.upiAmount);
      if (pre.snacksAmount !== void 0) pre.snacksAmount = toNum(pre.snacksAmount);
      if (pre.snacksCash !== void 0) pre.snacksCash = toNum(pre.snacksCash);
      if (pre.snacksUpi !== void 0) pre.snacksUpi = toNum(pre.snacksUpi);
      if ((!pre.totalAmount || pre.totalAmount === 0) && (pre.cashAmount || pre.upiAmount)) {
        pre.totalAmount = toNum(pre.cashAmount) + toNum(pre.upiAmount);
      }
      const bookingData = insertBookingSchema.parse(pre);
      console.log("Parsed booking data for upsert:", bookingData);
      let repeatCount = 0;
      if (bookingData.phoneNumber) {
        try {
          const existingBookings = await storage.getBookingsByPhoneNumber(
            bookingData.phoneNumber
          );
          const existing = await storage.getBookingByPhoneDateAndSlot(
            bookingData.phoneNumber,
            bookingData.bookingDate,
            bookingData.timeSlot
          );
          repeatCount = existing ? existingBookings.length - 1 : existingBookings.length;
        } catch (error) {
          console.warn("Error counting repeat bookings:", error);
        }
      }
      const bookingDataWithRepeat = {
        ...bookingData,
        repeatCount
      };
      const totalPaid = bookingData.cashAmount + bookingData.upiAmount;
      const snacksPaid = (bookingData.snacksCash || 0) + (bookingData.snacksUpi || 0);
      if (Math.abs(totalPaid - bookingData.totalAmount) > 0.01) {
        return res.status(400).json({ message: "Cash + UPI must equal total amount" });
      }
      const snacksAmount = bookingData.snacksAmount || 0;
      const snacksDiff = Math.abs(snacksPaid - snacksAmount);
      if (snacksAmount > 0 && snacksDiff > 0.01) {
        return res.status(400).json({
          message: `Snacks cash + UPI must equal snacks amount (${snacksPaid.toFixed(2)} \u2260 ${snacksAmount.toFixed(2)})`,
          details: {
            snacksCash: bookingData.snacksCash || 0,
            snacksUpi: bookingData.snacksUpi || 0,
            snacksTotal: snacksPaid,
            expectedSnacksAmount: snacksAmount,
            difference: snacksDiff
          }
        });
      }
      let creatorId = userId;
      try {
        let existingUser = await storage.getUser(userId);
        if (!existingUser) {
          await storage.upsertUser({
            id: userId,
            email: req.user.claims.email || "admin@rosae.com",
            firstName: req.user.claims.first_name || req.user.claims.firstName || "Admin",
            lastName: req.user.claims.last_name || req.user.claims.lastName || "User",
            profileImageUrl: req.user.claims.profile_image_url || req.user.claims.profileImageUrl || null,
            role: "admin"
          });
        }
      } catch (dbError) {
        console.error("Error ensuring user exists:", dbError);
        const adminUsers = await storage.getAllUsers();
        const adminUser = adminUsers.find((user) => user.role === "admin");
        if (adminUser) {
          creatorId = adminUser.id;
        }
      }
      const result = await storage.upsertBooking({
        ...bookingDataWithRepeat,
        createdBy: creatorId
      });
      const action = result.action === "updated" ? "UPDATE" : "CREATE";
      const description = result.action === "updated" ? `Updated booking for ${bookingData.theatreName}` : `Created booking for ${bookingData.theatreName}`;
      await storage.logActivity(
        creatorId,
        action,
        "BOOKING",
        result.booking.id,
        description
      );
      res.json(result);
    } catch (error) {
      console.error("Error upserting booking:", error);
      if (error.name === "ZodError") {
        const details = error.errors?.map((e) => `${e.path.join(".")}: ${e.message}`).join(", ");
        return res.status(400).json({ message: "Validation failed", details, errors: error.errors });
      }
      res.status(500).json({ message: "Failed to upsert booking", details: error?.message });
    }
  });
  app2.get("/api/bookings", isAuthenticated, async (req, res) => {
    try {
      const page = req.query.page ? parseInt(req.query.page) : 1;
      const pageSize = req.query.pageSize ? parseInt(req.query.pageSize) : 10;
      const filters = {
        dateFilter: req.query.dateFilter,
        phoneFilter: req.query.phoneFilter,
        bookingDateFilter: req.query.bookingDateFilter,
        repeatCountFilter: req.query.repeatCountFilter
      };
      const result = await storage.getAllBookings(page, pageSize, filters);
      res.json(result);
    } catch (error) {
      console.error("Error fetching bookings:", error);
      res.status(500).json({ message: "Failed to fetch bookings" });
    }
  });
  app2.get("/api/bookings/date-range", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      if (!startDate || !endDate) {
        return res.status(400).json({ message: "Start date and end date are required" });
      }
      const bookings2 = await storage.getBookingsByDateRange(
        startDate,
        endDate
      );
      res.json(bookings2);
    } catch (error) {
      console.error("Error fetching bookings by date range:", error);
      res.status(500).json({ message: "Failed to fetch bookings" });
    }
  });
  app2.get("/api/bookings/search", isAuthenticated, async (req, res) => {
    try {
      const { phone } = req.query;
      if (!phone) {
        return res.status(400).json({ message: "Phone number is required" });
      }
      const bookings2 = await storage.getBookingsByPhoneNumber(phone);
      if (bookings2.length === 0) {
        return res.status(404).json({ message: "No bookings found for this phone number" });
      }
      res.json(bookings2);
    } catch (error) {
      console.error("Error searching bookings by phone:", error);
      res.status(500).json({ message: "Failed to search bookings" });
    }
  });
  app2.get("/api/bookings/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const booking = await storage.getBookingById(id);
      if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
      }
      res.json(booking);
    } catch (error) {
      console.error("Error fetching booking by ID:", error);
      res.status(500).json({ message: "Failed to fetch booking" });
    }
  });
  app2.post("/api/expenses", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user.claims.sub;
      console.log("/api/expenses payload:", JSON.stringify(req.body));
      const expenseData = insertExpenseSchema.parse(req.body);
      const expense = await storage.createExpense({
        ...expenseData,
        createdBy: userId
      });
      console.log("/api/expenses created:", JSON.stringify(expense));
      await storage.logActivity(
        userId,
        "CREATE",
        "EXPENSE",
        expense.id,
        `Created expense: ${expenseData.description} by ${expenseData.creatorName || "Unknown"}`
      );
      res.json(expense);
    } catch (error) {
      console.error("Error creating expense:", error);
      res.status(500).json({ message: "Failed to create expense" });
    }
  });
  app2.post("/api/ad-spends", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user.claims.sub;
      const { insertAdSpendSchema: insertAdSpendSchema2 } = await Promise.resolve().then(() => (init_schema(), schema_exports));
      console.log("Received ad spend data:", JSON.stringify(req.body, null, 2));
      const data = insertAdSpendSchema2.parse(req.body);
      const created = await storage.createAdSpend({ ...data, createdBy: userId });
      await storage.logActivity(userId, "CREATE", "AD_SPEND", created.id, `Created ad spend: ${data.campaignName}`);
      res.json(created);
    } catch (error) {
      console.error("Error creating ad spend:", error);
      if (error.name === "ZodError") {
        const validationErrors = error.errors.map((err) => `${err.path.join(".")}: ${err.message}`).join(", ");
        return res.status(400).json({
          message: "Validation failed",
          details: validationErrors,
          errors: error.errors
        });
      }
      if (error.message && error.message.includes("UNIQUE constraint")) {
        return res.status(409).json({
          message: "A record with this data already exists"
        });
      }
      if (error.message && error.message.includes("FOREIGN KEY constraint")) {
        return res.status(400).json({
          message: "Invalid user reference"
        });
      }
      res.status(500).json({
        message: "Failed to create ad spend",
        details: error.message || "Unknown error occurred"
      });
    }
  });
  app2.get("/api/ad-spends", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, campaignName, platform, maxCpl } = req.query;
      const rows = await storage.getAdSpends({
        startDate,
        endDate,
        campaignName,
        platform,
        maxCpl: typeof maxCpl !== "undefined" ? Number(maxCpl) : void 0
      });
      res.json(rows);
    } catch (error) {
      console.error("Error fetching ad spends:", error);
      res.status(500).json({ message: "Failed to fetch ad spends" });
    }
  });
  app2.patch("/api/ad-spends/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const { insertAdSpendSchema: insertAdSpendSchema2 } = await Promise.resolve().then(() => (init_schema(), schema_exports));
      const data = insertAdSpendSchema2.parse(req.body);
      const updated = await storage.updateAdSpend(id, data);
      res.json(updated);
    } catch (error) {
      console.error("Error updating ad spend:", error);
      if (error.name === "ZodError") {
        const validationErrors = error.errors.map((err) => `${err.path.join(".")}: ${err.message}`).join(", ");
        return res.status(400).json({
          message: "Validation failed",
          details: validationErrors,
          errors: error.errors
        });
      }
      if (error.message && error.message.includes("not found")) {
        return res.status(404).json({
          message: "Ad spend record not found"
        });
      }
      res.status(500).json({
        message: "Failed to update ad spend",
        details: error.message || "Unknown error occurred"
      });
    }
  });
  app2.delete("/api/ad-spends/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteAdSpend(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting ad spend:", error);
      res.status(500).json({ message: "Failed to delete ad spend" });
    }
  });
  app2.get("/api/daily-income", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, paymentType } = req.query;
      const filters = {
        startDate,
        endDate,
        paymentType
      };
      const dailyIncomes = await storage.getDailyIncomes(filters);
      res.json(dailyIncomes);
    } catch (error) {
      console.error("Error fetching daily incomes:", error);
      res.status(500).json({ message: "Failed to fetch daily incomes" });
    }
  });
  app2.post("/api/daily-income", isAuthenticated, async (req, res) => {
    try {
      const { insertDailyIncomeSchema: insertDailyIncomeSchema2 } = await Promise.resolve().then(() => (init_schema(), schema_exports));
      const userId = req.user.claims.sub;
      const data = insertDailyIncomeSchema2.parse(req.body);
      const dailyIncomeData = {
        ...data,
        createdBy: userId
      };
      const result = await storage.createDailyIncome(dailyIncomeData);
      res.json(result);
    } catch (error) {
      console.error("Error creating daily income:", error);
      res.status(500).json({ message: "Failed to create daily income" });
    }
  });
  app2.put("/api/daily-income/:id", isAuthenticated, async (req, res) => {
    try {
      const { insertDailyIncomeSchema: insertDailyIncomeSchema2 } = await Promise.resolve().then(() => (init_schema(), schema_exports));
      const { id } = req.params;
      const data = insertDailyIncomeSchema2.parse(req.body);
      const result = await storage.updateDailyIncome(id, data);
      if (!result) {
        return res.status(404).json({ message: "Daily income record not found" });
      }
      res.json(result);
    } catch (error) {
      console.error("Error updating daily income:", error);
      res.status(500).json({ message: "Failed to update daily income" });
    }
  });
  app2.delete("/api/daily-income/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const result = await storage.deleteDailyIncome(id);
      if (!result) {
        return res.status(404).json({ message: "Daily income record not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting daily income:", error);
      res.status(500).json({ message: "Failed to delete daily income" });
    }
  });
  app2.post("/api/daily-income/sync", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user.claims.sub;
      const { startDate, endDate, mode } = req.body || {};
      const results = await storage.syncDailyIncomeFromBookings({ startDate, endDate, mode }, userId);
      res.json({ success: true, records: results });
    } catch (error) {
      console.error("Error syncing daily income:", error);
      res.status(500).json({ message: "Failed to sync daily income" });
    }
  });
  app2.get("/api/expenses", isAuthenticated, async (req, res) => {
    try {
      const { limit } = req.query;
      const expenses2 = await storage.getAllExpenses(
        limit ? parseInt(limit) : void 0
      );
      res.json(expenses2);
    } catch (error) {
      console.error("Error fetching expenses:", error);
      res.status(500).json({ message: "Failed to fetch expenses" });
    }
  });
  app2.post("/api/lead-infos", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user.claims.sub;
      const payload = insertLeadInfoSchema.parse(req.body);
      const created = await storage.createLeadInfo({ ...payload, createdBy: userId });
      res.json(created);
    } catch (error) {
      console.error("Error creating lead info:", error);
      res.status(500).json({ message: "Failed to create lead info" });
    }
  });
  app2.get("/api/lead-infos", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, source } = req.query;
      const rows = await storage.listLeadInfos({ startDate, endDate, source });
      res.json(rows);
    } catch (error) {
      console.error("Error listing lead infos:", error);
      res.status(500).json({ message: "Failed to fetch lead infos" });
    }
  });
  app2.get("/api/lead-infos/stats", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      const stats = await storage.getLeadStats({ startDate, endDate });
      res.json(stats);
    } catch (error) {
      console.error("Error fetching lead stats:", error);
      res.status(500).json({ message: "Failed to fetch lead stats" });
    }
  });
  app2.get("/api/lead-infos/export", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, source } = req.query;
      const csv = await storage.exportLeadInfosCSV({ startDate, endDate, source });
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", 'attachment; filename="lead_infos.csv"');
      res.send(csv);
    } catch (error) {
      console.error("Error exporting lead infos:", error);
      res.status(500).json({ message: "Failed to export lead infos" });
    }
  });
  app2.post("/api/lead-infos/notify-missing-yesterday", isAuthenticated, async (req, res) => {
    try {
      const d = /* @__PURE__ */ new Date();
      d.setDate(d.getDate() - 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      const ymd = `${y}-${m}-${day}`;
      const result = await storage.createLeadNotificationsIfMissing(ymd);
      res.json(result);
    } catch (error) {
      console.error("Error creating missing-yesterday notifications:", error);
      res.status(500).json({ message: "Failed to trigger notifications" });
    }
  });
  app2.post("/api/revenue/goal", isAuthenticated, async (req, res) => {
    try {
      const sessionUser = req.user;
      let dbUser = null;
      if (sessionUser.claims.sub) {
        dbUser = await storage.getUser(sessionUser.claims.sub);
      }
      if (!dbUser && sessionUser.claims.email) {
        dbUser = await storage.getUserByEmail(sessionUser.claims.email);
      }
      const userRole = dbUser?.role || (sessionUser.claims.email === "admin@rosae.com" || sessionUser.claims.email === "rosaeleisure@gmail.com" ? "admin" : "employee");
      if (userRole !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }
      const userId = sessionUser.claims.sub;
      const result = await storage.setMonthlyGoal({ ...req.body, createdBy: userId });
      res.json(result);
    } catch (error) {
      console.error("Error setting monthly goal:", error);
      res.status(500).json({ message: "Failed to set monthly goal" });
    }
  });
  app2.get("/api/revenue/progress", isAuthenticated, async (req, res) => {
    try {
      const { month } = req.query;
      if (!month) {
        return res.status(400).json({ message: "Month parameter required (YYYY-MM format)" });
      }
      const progress = await storage.getRevenueProgress(month);
      res.json(progress);
    } catch (error) {
      console.error("Error getting revenue progress:", error);
      res.status(500).json({ message: "Failed to get revenue progress" });
    }
  });
  app2.post("/api/notifications/check-revenue", isAuthenticated, async (req, res) => {
    try {
      const user = req.user;
      if (user.claims.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }
      const { month } = req.body;
      if (!month) {
        return res.status(400).json({ message: "Month parameter required (YYYY-MM format)" });
      }
      const result = await storage.checkAndCreateRevenueNotifications(month);
      res.json(result);
    } catch (error) {
      console.error("Error checking revenue notifications:", error);
      res.status(500).json({ message: "Failed to check revenue notifications" });
    }
  });
  app2.post("/api/notifications/check-cancellations", isAuthenticated, async (req, res) => {
    try {
      const user = req.user;
      if (user.claims.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }
      const result = await storage.checkCancellationRate();
      res.json(result);
    } catch (error) {
      console.error("Error checking cancellation rate:", error);
      res.status(500).json({ message: "Failed to check cancellation rate" });
    }
  });
  app2.post("/api/notifications/:id/read", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const result = await storage.markNotificationAsRead(id, userId);
      res.json(result);
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ message: "Failed to mark notification as read" });
    }
  });
  app2.get("/api/expenses/export", isAuthenticated, async (req, res) => {
    try {
      const category = req.query.category || "";
      const rows = category ? await storage.getExpensesByCategory(category) : await storage.getAllExpenses();
      const q = (v) => `"${(v ?? "").toString().replace(/"/g, '""')}"`;
      const getPaidViaLabel = (r) => {
        const cash = Number(r.paidCash || 0);
        const upi = Number(r.paidUpi || 0);
        if (cash > 0 && upi > 0) return "U&C";
        if (cash > 0) return "Cash";
        if (upi > 0) return "UPI";
        return "-";
      };
      const header = [
        "Date",
        "Category",
        "Description",
        "Created By",
        "Paid Via",
        "Paid Cash",
        "Paid UPI",
        "Amount"
      ];
      const lines = rows.map((r) => [
        q(r.expenseDate),
        q(r.category),
        q(r.description || ""),
        q(r.creatorName || ""),
        q(getPaidViaLabel(r)),
        q(r.paidCash ?? ""),
        q(r.paidUpi ?? ""),
        q(r.amount)
      ].join(","));
      const csv = [header.join(","), ...lines].join("\n");
      const filename = `expenses${category ? "_" + category : ""}.csv`;
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(csv);
    } catch (error) {
      console.error("Error exporting expenses:", error);
      res.status(500).json({ message: "Failed to export expenses" });
    }
  });
  app2.get("/api/analytics/daily-revenue", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, days: daysStr } = req.query;
      let dailyRevenue;
      if (startDate || endDate) {
        dailyRevenue = await storage.getDailyRevenue({ startDate, endDate });
      } else {
        const days = daysStr ? parseInt(daysStr, 10) : 7;
        dailyRevenue = await storage.getDailyRevenue(days);
      }
      res.json(dailyRevenue);
    } catch (error) {
      console.error("Error fetching daily revenue:", error);
      res.status(500).json({ error: "Failed to fetch daily revenue data" });
    }
  });
  app2.get(
    "/api/analytics/payment-methods",
    isAuthenticated,
    async (req, res) => {
      try {
        const { startDate, endDate } = req.query;
        const paymentMethods = await storage.getPaymentMethodBreakdown({ startDate, endDate });
        res.json(paymentMethods);
      } catch (error) {
        console.error("Error fetching payment methods breakdown:", error);
        res.status(500).json({ error: "Failed to fetch payment methods data" });
      }
    }
  );
  app2.get("/api/analytics/time-slots", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      const timeSlots = await storage.getTimeSlotPerformance({ startDate, endDate });
      res.json(timeSlots);
    } catch (error) {
      console.error("Error fetching time slot performance:", error);
      res.status(500).json({ error: "Failed to fetch time slot data" });
    }
  });
  app2.post(
    "/api/leave-applications",
    isAuthenticated,
    async (req, res) => {
      try {
        const userId = req.user.claims.sub;
        const leaveData = insertLeaveApplicationSchema.parse(req.body);
        const leave = await storage.createLeaveApplication({
          ...leaveData,
          userId
        });
        try {
          const start = new Date(leaveData.startDate);
          const end = new Date(leaveData.endDate);
          const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1e3 * 60 * 60 * 24)) + 1);
          const year = start.getFullYear();
          await storage.adjustLeaveUsed(userId, leaveData.leaveType, year, days);
        } catch (e) {
          console.warn("Could not adjust leave balance:", e);
        }
        await storage.logActivity(
          userId,
          "CREATE",
          "LEAVE_APPLICATION",
          leave.id,
          `Applied for ${leaveData.leaveType} from ${leaveData.startDate} to ${leaveData.endDate}`
        );
        try {
          await storage.createNotification({
            userId,
            title: `Leave request submitted (${leaveData.leaveType})`,
            body: `${leaveData.startDate} \u2192 ${leaveData.endDate}`,
            relatedType: "leave_application",
            relatedId: leave.id
          });
        } catch {
        }
        res.json(leave);
      } catch (error) {
        console.error("Error creating leave application:", error);
        res.status(500).json({ message: "Failed to create leave application" });
      }
    }
  );
  app2.get("/api/leave-applications", isAuthenticated, async (req, res) => {
    try {
      const leaves = await storage.getLeaveApplications();
      res.json(leaves);
    } catch (error) {
      console.error("Error fetching leave applications:", error);
      res.status(500).json({ message: "Failed to fetch leave applications" });
    }
  });
  app2.patch(
    "/api/leave-applications/:id/status",
    isAuthenticated,
    async (req, res) => {
      try {
        const userId = req.user.claims.sub;
        const { id } = req.params;
        const { status } = req.body;
        if (!["approved", "rejected"].includes(status)) {
          return res.status(400).json({ message: "Invalid status" });
        }
        const updatedLeave = await storage.updateLeaveStatus(
          id,
          status,
          userId
        );
        await storage.logActivity(
          userId,
          "UPDATE",
          "LEAVE_APPLICATION",
          id,
          `${status} leave application`
        );
        try {
          const apps = await storage.getLeaveApplications();
          const app3 = apps.find((a) => a.id === id);
          if (app3) {
            const title = `Leave ${status}`;
            const body = `${app3.startDate} \u2192 ${app3.endDate}`;
            await storage.createNotification({ userId: app3.userId, title, body, relatedType: "leave_application", relatedId: id });
            if (status === "rejected") {
              const start = new Date(app3.startDate);
              const end = new Date(app3.endDate);
              const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1e3 * 60 * 60 * 24)) + 1);
              const year = start.getFullYear();
              await storage.adjustLeaveUsed(app3.userId, app3.leaveType, year, -days);
            }
          }
        } catch (e) {
          console.warn("Notify/adjust on status error:", e);
        }
        res.json(updatedLeave);
      } catch (error) {
        console.error("Error updating leave status:", error);
        res.status(500).json({ message: "Failed to update leave status" });
      }
    }
  );
  app2.get("/api/leave-types", isAuthenticated, async (req, res) => {
    try {
      const types = await storage.getLeaveTypes();
      res.json(types);
    } catch (error) {
      console.error("Error fetching leave types:", error);
      res.status(500).json({ message: "Failed to fetch leave types" });
    }
  });
  app2.get("/api/leave-balances", isAuthenticated, async (req, res) => {
    try {
      const year = req.query.year ? parseInt(req.query.year) : void 0;
      const userId = req.query.userId || req.user.claims.sub;
      const balances = await storage.getLeaveBalancesByUser(userId, year);
      res.json(balances);
    } catch (error) {
      console.error("Error fetching leave balances:", error);
      res.status(500).json({ message: "Failed to fetch leave balances" });
    }
  });
  app2.post("/api/config/leave-type", isAuthenticated, async (req, res) => {
    try {
      const sessionEmail = req.user?.claims?.email;
      let isAdmin = sessionEmail === "admin@rosae.com";
      if (!isAdmin) {
        try {
          const dbUser = await storage.getUser(req.user?.claims?.sub);
          isAdmin = dbUser?.role === "admin";
        } catch {
        }
      }
      if (!isAdmin) {
        return res.status(403).json({ message: "Only admins can manage leave types" });
      }
      const { id, code, name, defaultAnnual, active } = req.body || {};
      const saved = await storage.upsertLeaveType({ id, code, name, defaultAnnual, active });
      res.json(saved);
    } catch (error) {
      console.error("Error upserting leave type:", error);
      res.status(500).json({ message: "Failed to upsert leave type" });
    }
  });
  app2.post("/api/admin/leave-balance", isAuthenticated, async (req, res) => {
    try {
      const claims = req.user?.claims || {};
      let isAdmin = claims.email === "admin@rosae.com" || claims.role === "admin";
      if (!isAdmin) {
        try {
          const dbUser = await storage.getUser(claims.sub);
          isAdmin = dbUser?.role === "admin";
        } catch {
        }
      }
      if (!isAdmin) {
        return res.status(403).json({ message: "Only admins can set leave balances" });
      }
      const { userId, leaveTypeCode, year, allocated } = req.body || {};
      if (!userId || !leaveTypeCode || typeof year !== "number" || typeof allocated !== "number") {
        return res.status(400).json({ message: "userId, leaveTypeCode, year (number), allocated (number) are required" });
      }
      const saved = await storage.setLeaveBalance(userId, leaveTypeCode, year, allocated);
      res.json(saved);
    } catch (error) {
      console.error("Error setting leave balance:", error);
      res.status(500).json({ message: "Failed to set leave balance" });
    }
  });
  app2.get("/api/notifications", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user.claims.sub;
      const list = await storage.listNotifications(userId);
      res.json(list);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });
  app2.patch("/api/notifications/:id/read", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const { isRead } = req.body;
      const updated = await storage.markNotificationRead(id, Boolean(isRead ?? true));
      res.json(updated);
    } catch (error) {
      console.error("Error updating notification:", error);
      res.status(500).json({ message: "Failed to update notification" });
    }
  });
  app2.get("/api/feedbacks", isAuthenticated, async (req, res) => {
    try {
      const { collected, theatreName, date, timeSlot, page = "1", pageSize = "20" } = req.query;
      const result = await storage.listFeedbacks({
        collected: typeof collected === "string" ? collected === "true" : void 0,
        theatreName: theatreName || void 0,
        date: date || void 0,
        timeSlot: timeSlot || void 0
      }, parseInt(page, 10), parseInt(pageSize, 10));
      res.json(result);
    } catch (error) {
      console.error("Error fetching feedbacks:", error);
      res.status(500).json({ message: "Failed to fetch feedbacks" });
    }
  });
  app2.get("/api/feedbacks/pending", isAuthenticated, async (req, res) => {
    try {
      const { theatreName, date, timeSlot, page = "1", pageSize = "20" } = req.query;
      const result = await storage.listBookingsNeedingFeedback({ theatreName, date, timeSlot }, parseInt(page, 10), parseInt(pageSize, 10));
      res.json(result);
    } catch (error) {
      console.error("Error fetching bookings needing feedback:", error);
      res.status(500).json({ message: "Failed to fetch pending feedbacks" });
    }
  });
  app2.post("/api/feedbacks", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user.claims.sub;
      const { bookingId, collected, reason } = req.body;
      if (!bookingId || typeof collected !== "boolean") return res.status(400).json({ message: "bookingId and collected are required" });
      const booking = await storage.getBookingById(bookingId);
      const fb = await storage.upsertFeedback({
        bookingId,
        bookingDate: booking?.bookingDate || null,
        timeSlot: booking?.timeSlot || null,
        theatreName: booking?.theatreName || null,
        // New: denormalize customer info
        customerName: booking?.customerName || null,
        phoneNumber: booking?.phoneNumber || null,
        collected,
        reason: collected ? null : reason || null,
        createdBy: userId
      });
      if (!collected) {
        await storage.createFollowUpForFeedback({
          bookingId,
          customerName: booking?.customerName || null,
          phoneNumber: booking?.phoneNumber || null,
          reason: reason || "Feedback not collected",
          createdBy: userId
        });
      } else {
        try {
          await storage.closePendingFollowUpsForBooking(bookingId);
        } catch {
        }
      }
      res.json(fb);
    } catch (error) {
      console.error("Error upserting feedback:", error);
      res.status(500).json({ message: "Failed to save feedback" });
    }
  });
  app2.post("/api/feedbacks/mark-collected", isAuthenticated, async (req, res) => {
    try {
      const { bookingId } = req.body || {};
      if (!bookingId) return res.status(400).json({ message: "bookingId is required" });
      const latest = await storage.getLatestFeedbackForBooking(bookingId);
      if (latest) {
        const updated = await storage.upsertFeedback({ id: latest.id, bookingId, collected: true, reason: null });
        try {
          await storage.closePendingFollowUpsForBooking(bookingId);
        } catch {
        }
        return res.json(updated);
      }
      const booking = await storage.getBookingById(bookingId);
      const created = await storage.upsertFeedback({
        bookingId,
        bookingDate: booking?.bookingDate || null,
        timeSlot: booking?.timeSlot || null,
        theatreName: booking?.theatreName || null,
        customerName: booking?.customerName || null,
        phoneNumber: booking?.phoneNumber || null,
        collected: true,
        reason: null
      });
      try {
        await storage.closePendingFollowUpsForBooking(bookingId);
      } catch {
      }
      res.json(created);
    } catch (error) {
      console.error("Error marking feedback collected:", error);
      res.status(500).json({ message: "Failed to mark collected" });
    }
  });
  app2.get("/api/feedbacks/export", isAuthenticated, async (req, res) => {
    try {
      const { collected, theatreName, date, timeSlot } = req.query;
      const csv = await storage.exportFeedbacksCSV({
        collected: typeof collected === "string" ? collected === "true" : void 0,
        theatreName: theatreName || void 0,
        date: date || void 0,
        timeSlot: timeSlot || void 0
      });
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", 'attachment; filename="feedbacks.csv"');
      res.send(csv);
    } catch (error) {
      console.error("Error exporting feedbacks:", error);
      res.status(500).json({ message: "Failed to export feedbacks" });
    }
  });
  app2.get("/api/follow-ups", isAuthenticated, async (req, res) => {
    try {
      const { type, status } = req.query;
      const rows = await storage.listFollowUps({
        type: type || void 0,
        status: status || void 0
      });
      res.json({ rows });
    } catch (error) {
      console.error("Error fetching follow-ups:", error);
      res.status(500).json({ message: "Failed to fetch follow-ups" });
    }
  });
  app2.post("/api/follow-ups", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const body = req.body || {};
      const created = await storage.createFollowUp({
        bookingId: body.bookingId || null,
        customerName: String(body.customerName || ""),
        phoneNumber: String(body.phoneNumber || ""),
        followUpDate: String(body.followUpDate || ""),
        note: String(body.note || ""),
        category: body.category || body.type || "general",
        type: body.type || void 0,
        createdBy: userId
      });
      res.status(201).json(created);
    } catch (error) {
      console.error("Error creating follow-up:", error);
      res.status(500).json({ message: "Failed to create follow-up" });
    }
  });
  app2.patch("/api/follow-ups/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      if (status === "completed") {
        const updated = await storage.markFollowUpCompleted(id);
        let latestFeedback = null;
        try {
          if (updated?.bookingId) {
            latestFeedback = await storage.getLatestFeedbackForBooking(updated.bookingId);
          }
        } catch {
        }
        return res.json({ ...updated, latestFeedback });
      }
      if (status === "cancelled") {
        const updated = await storage.cancelFollowUp(id);
        return res.json(updated);
      }
      return res.status(400).json({ message: "Unsupported status update" });
    } catch (error) {
      console.error("Error updating follow-up:", error);
      res.status(500).json({ message: "Failed to update follow-up" });
    }
  });
  app2.delete("/api/follow-ups/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteFollowUp(id);
      res.json({ ok: true });
    } catch (error) {
      console.error("Error deleting follow-up:", error);
      res.status(500).json({ message: "Failed to delete follow-up" });
    }
  });
  app2.get("/api/lead-infos", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, source } = req.query;
      const rows = await storage.listLeadInfos({
        startDate: startDate || void 0,
        endDate: endDate || void 0,
        source: source || void 0
      });
      res.json(rows);
    } catch (error) {
      console.error("Error fetching lead infos:", error);
      res.status(500).json({ message: "Failed to fetch lead infos" });
    }
  });
  app2.post("/api/lead-infos", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user.claims.sub;
      const body = req.body || {};
      const payload = {
        date: String(body.date),
        shift: String(body.shift),
        source: String(body.source),
        totalLeads: Number(body.totalLeads || 0),
        goodLeads: Number(body.goodLeads || 0),
        badLeads: Number(body.badLeads || 0),
        callsMade: Number(body.callsMade || 0),
        description: body.description ? String(body.description) : null,
        createdBy: userId
      };
      const saved = await storage.createLeadInfo(payload);
      res.json(saved);
    } catch (error) {
      console.error("Error creating lead info:", error);
      res.status(500).json({ message: "Failed to save lead info" });
    }
  });
  app2.get("/api/lead-infos/export", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, source } = req.query;
      const csv = await storage.exportLeadInfosCSV({
        startDate: startDate || void 0,
        endDate: endDate || void 0,
        source: source || void 0
      });
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", 'attachment; filename="lead_infos.csv"');
      res.send(csv);
    } catch (error) {
      console.error("Error exporting lead infos:", error);
      res.status(500).json({ message: "Failed to export lead infos" });
    }
  });
  app2.post("/api/lead-infos/notify-missing", isAuthenticated, async (req, res) => {
    try {
      const date = req.query.date || new Date(Date.now() - 24 * 60 * 60 * 1e3).toISOString().slice(0, 10);
      const result = await storage.createLeadNotificationsIfMissing(date);
      res.json(result);
    } catch (error) {
      console.error("Error notifying missing lead infos:", error);
      res.status(500).json({ message: "Failed to trigger notifications" });
    }
  });
  app2.get("/api/analytics/daily-revenue", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, days } = req.query;
      let data;
      if (startDate || endDate) {
        data = await storage.getDailyRevenue({ startDate, endDate });
      } else {
        data = await storage.getDailyRevenue(days ? parseInt(days) : 7);
      }
      res.json(data);
    } catch (error) {
      console.error("Error fetching daily revenue:", error);
      res.status(500).json({ message: "Failed to fetch daily revenue" });
    }
  });
  app2.get(
    "/api/analytics/payment-methods",
    isAuthenticated,
    async (req, res) => {
      try {
        const { startDate, endDate } = req.query;
        const data = await storage.getPaymentMethodBreakdown({ startDate, endDate });
        res.json(data);
      } catch (error) {
        console.error("Error fetching payment method breakdown:", error);
        res.status(500).json({ message: "Failed to fetch payment method breakdown" });
      }
    }
  );
  app2.get("/api/analytics/time-slots", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      const data = await storage.getTimeSlotPerformance({ startDate, endDate });
      res.json(data);
    } catch (error) {
      console.error("Error fetching time slot performance:", error);
      res.status(500).json({ message: "Failed to fetch time slot performance" });
    }
  });
  app2.get("/api/expenses/export", isAuthenticated, async (req, res) => {
    try {
      const { category, startDate, endDate } = req.query;
      let expenses2;
      if (category) {
        expenses2 = await storage.getExpensesByCategory(category);
      } else if (startDate && endDate) {
        expenses2 = await storage.getExpensesByDateRange(
          startDate,
          endDate
        );
      } else {
        expenses2 = await storage.getAllExpenses();
      }
      const csvHeaders = "Date,Category,Description,Created By,Amount\n";
      const csvData = expenses2.map(
        (expense) => `${expense.expenseDate},${expense.category},"${expense.description}",${expense.creatorName || ""},${expense.amount}`
      ).join("\n");
      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="expenses.csv"'
      );
      res.send(csvHeaders + csvData);
    } catch (error) {
      console.error("Error exporting expenses:", error);
      res.status(500).json({ message: "Failed to export expenses" });
    }
  });
  app2.post("/api/webhooks/booking", async (req, res) => {
    try {
      const bookingData = req.body;
      if (!bookingData.theatreName || !bookingData.timeSlot || !bookingData.guests || !bookingData.totalAmount || !bookingData.cashAmount || !bookingData.upiAmount || !bookingData.bookingDate) {
        return res.status(400).json({
          message: "Missing required booking fields",
          requiredFields: [
            "theatreName",
            "timeSlot",
            "guests",
            "totalAmount",
            "cashAmount",
            "upiAmount",
            "bookingDate"
          ]
        });
      }
      if (bookingData.phoneNumber) {
        let phoneNumber = String(bookingData.phoneNumber).trim();
        let isValidPhone = true;
        if (phoneNumber.startsWith("+91")) {
          phoneNumber = phoneNumber.substring(3).trim();
        }
        if (phoneNumber.startsWith("0")) {
          phoneNumber = phoneNumber.substring(1);
        }
        phoneNumber = phoneNumber.replace(/[\s\-\(\)\.]/g, "");
        if (!/^\d{10}$/.test(phoneNumber)) {
          isValidPhone = false;
          let errorMessage = "Phone number must be exactly 10 digits";
          if (phoneNumber.length < 10) {
            errorMessage = "that particular booking has uneven phonennumber pls chek that";
          } else if (phoneNumber.length > 10) {
            errorMessage = `Phone number is too long (${phoneNumber.length} digits). Must be exactly 10 digits.`;
          }
          return res.status(400).json({
            message: "Invalid phone number format in webhook",
            details: errorMessage,
            suggestion: "Please provide a valid 10-digit phone number (e.g., 9876543210)"
          });
        }
        bookingData.phoneNumber = phoneNumber;
      } else {
        console.log("No phone number provided in webhook booking");
      }
      const totalPaid = bookingData.cashAmount + bookingData.upiAmount;
      const snacksPaid = (bookingData.snacksCash || 0) + (bookingData.snacksUpi || 0);
      if (Math.abs(totalPaid - bookingData.totalAmount) > 0.01) {
        return res.status(400).json({ message: "Cash + UPI must equal total amount" });
      }
      const snacksAmount = bookingData.snacksAmount || 0;
      const snacksDiff = Math.abs(snacksPaid - snacksAmount);
      if (snacksAmount > 0 && snacksDiff > 0.01) {
        return res.status(400).json({
          message: `Snacks cash + UPI must equal snacks amount (${snacksPaid.toFixed(2)} \u2260 ${snacksAmount.toFixed(2)})`,
          details: {
            snacksCash: bookingData.snacksCash || 0,
            snacksUpi: bookingData.snacksUpi || 0,
            snacksTotal: snacksPaid,
            expectedSnacksAmount: snacksAmount,
            difference: snacksDiff
          }
        });
      }
      let adminUsers = await storage.getAllUsers();
      let adminUser = adminUsers.find((user) => user.role === "admin");
      if (!adminUser) {
        const defaultAdmin = {
          id: "admin-001",
          email: "admin@rosae.com",
          firstName: "Admin",
          lastName: "User",
          profileImageUrl: null,
          role: "admin",
          active: true
        };
        adminUser = await storage.upsertUser(defaultAdmin);
      }
      const booking = await storage.createBooking({
        ...bookingData,
        createdBy: adminUser.id
      });
      try {
      } catch (calendarError) {
        console.error(
          "Failed to create calendar event from webhook:",
          calendarError
        );
      }
      await storage.logActivity(
        adminUser.id,
        "CREATE",
        "BOOKING",
        booking.id,
        `Created booking via webhook for ${bookingData.theatreName}`
      );
      res.status(201).json({
        success: true,
        message: "Booking created successfully",
        bookingId: booking.id
      });
    } catch (error) {
      console.error("Error creating booking via webhook:", error);
      res.status(500).json({ message: "Failed to create booking" });
    }
  });
  app2.post("/api/tickets", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user.claims.sub;
      const { bookingId: bodyBookingId, phoneNumber, bookingDate, timeSlot, reason, notes } = req.body || {};
      if (!reason) return res.status(400).json({ message: "Reason is required" });
      let bookingId = bodyBookingId;
      let resolvedTimeSlot = timeSlot;
      if (!bookingId) {
        if (!phoneNumber || !bookingDate) {
          return res.status(400).json({ message: "Provide bookingId or phoneNumber + bookingDate" });
        }
        if (timeSlot) {
          const matched = await storage.getBookingByPhoneDateAndSlot(String(phoneNumber), String(bookingDate), String(timeSlot));
          if (!matched) return res.status(404).json({ message: "No booking found for given phone/date/slot" });
          bookingId = matched.id;
          resolvedTimeSlot = matched.timeSlot;
        } else {
          const bookingsForPhone = await storage.getBookingsByPhoneNumber(String(phoneNumber));
          const match = bookingsForPhone.filter((b) => String(b.bookingDate).trim() === String(bookingDate).trim()).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
          if (!match) return res.status(404).json({ message: "No booking found for given phone/date" });
          bookingId = match.id;
          resolvedTimeSlot = match.timeSlot;
        }
      }
      const booking = await storage.getBookingById(bookingId);
      if (!booking) return res.status(404).json({ message: "Booking not found" });
      const ticket = await storage.createTicket({ bookingId, reason, notes, timeSlot: resolvedTimeSlot ?? booking.timeSlot, createdBy: userId });
      res.status(201).json(ticket);
    } catch (error) {
      console.error("Create ticket error:", error);
      res.status(500).json({ message: "Failed to create ticket" });
    }
  });
  app2.get("/api/tickets", isAuthenticated, async (req, res) => {
    try {
      const { page, pageSize, bookingId, phoneNumber, reason, timeSlot, startDate, endDate } = req.query;
      const result = await storage.getTickets({
        page: page ? Number(page) : 1,
        pageSize: pageSize ? Number(pageSize) : 10,
        bookingId: bookingId || void 0,
        phoneNumber: phoneNumber || void 0,
        reason: reason && reason !== "all" ? reason : void 0,
        timeSlot: timeSlot || void 0,
        startDate: startDate || void 0,
        endDate: endDate || void 0
      });
      res.json(result);
    } catch (error) {
      console.error("List tickets error:", error);
      res.status(500).json({ message: "Failed to fetch tickets" });
    }
  });
  app2.patch("/api/tickets/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const { reason, notes, status } = req.body || {};
      if (!reason && !notes && !status) {
        return res.status(400).json({ message: "No fields to update" });
      }
      const updated = await storage.updateTicket(id, { reason, notes, status });
      if (!updated) return res.status(404).json({ message: "Ticket not found" });
      res.json(updated);
    } catch (error) {
      console.error("Update ticket error:", error);
      res.status(500).json({ message: "Failed to update ticket" });
    }
  });
  app2.delete("/api/tickets/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.softDeleteTicket(id);
      if (!deleted) return res.status(404).json({ message: "Ticket not found" });
      res.json({ success: true });
    } catch (error) {
      console.error("Delete ticket error:", error);
      res.status(500).json({ message: "Failed to delete ticket" });
    }
  });
  app2.get("/api/sales-reports", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      if (!startDate || !endDate) {
        return res.status(400).json({ message: "Start date and end date are required" });
      }
      const reports = await storage.getSalesReports();
      res.json(reports);
    } catch (error) {
      console.error("Error fetching sales reports:", error);
      res.status(500).json({ message: "Failed to fetch sales reports" });
    }
  });
  app2.post(
    "/api/sales-reports/generate",
    isAuthenticated,
    async (req, res) => {
      try {
        const userId = req.user.claims.sub;
        const { date } = req.body;
        if (!date) {
          return res.status(400).json({ message: "Date is required" });
        }
        const report = await storage.generateDailySalesReport(date, {});
        await storage.logActivity(
          userId,
          "GENERATE",
          "SALES_REPORT",
          report.id,
          `Generated sales report for ${date}`
        );
        res.json(report);
      } catch (error) {
        console.error("Error generating sales report:", error);
        res.status(500).json({ message: "Failed to generate sales report" });
      }
    }
  );
  app2.post("/api/bookings", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user.claims.sub;
      const body = req.body || {};
      if (!body.theatreName || !body.timeSlot || !body.customerName || !body.bookingDate) {
        return res.status(400).json({ message: "theatreName, timeSlot, customerName, bookingDate are required" });
      }
      let phoneNumber = String(body.phoneNumber || "").trim();
      let isValidPhone = true;
      let phoneErrorMessage = "";
      if (phoneNumber) {
        if (phoneNumber.startsWith("+91")) {
          phoneNumber = phoneNumber.substring(3).trim();
        }
        if (phoneNumber.startsWith("0")) {
          phoneNumber = phoneNumber.substring(1);
        }
        phoneNumber = phoneNumber.replace(/[\s\-\(\)\.]/g, "");
        if (!/^\d{10}$/.test(phoneNumber)) {
          isValidPhone = false;
          if (phoneNumber.length < 10) {
            phoneErrorMessage = "that particular booking has uneven phonennumber pls chek that";
          } else if (phoneNumber.length > 10) {
            phoneErrorMessage = `Phone number is too long (${phoneNumber.length} digits). Must be exactly 10 digits.`;
          } else {
            phoneErrorMessage = "Phone number contains invalid characters. Only digits are allowed.";
          }
          phoneNumber = "";
        }
      }
      if (body.phoneNumber && !isValidPhone) {
        return res.status(400).json({
          message: "Invalid phone number format",
          details: phoneErrorMessage,
          suggestion: "Please enter a valid 10-digit phone number (e.g., 9876543210)"
        });
      }
      const toCreate = {
        theatreName: String(body.theatreName),
        timeSlot: String(body.timeSlot),
        guests: Number(body.guests || 0),
        customerName: String(body.customerName || ""),
        phoneNumber: phoneNumber || null,
        totalAmount: Number(body.totalAmount || 0),
        cashAmount: Number(body.cashAmount || 0),
        upiAmount: Number(body.upiAmount || 0),
        snacksAmount: Number(body.snacksAmount || 0),
        snacksCash: Number(body.snacksCash || 0),
        snacksUpi: Number(body.snacksUpi || 0),
        bookingDate: String(body.bookingDate),
        isEighteenPlus: body.isEighteenPlus !== false,
        visited: body.visited !== false,
        repeatCount: Number(body.repeatCount || 0),
        createdBy: userId
      };
      const created = await storage.createBooking(toCreate);
      try {
        await sendWebhookNotification("create", { bookingId: created.id, eventData: { title: `${created.theatreName} Booking - ${created.guests} guests`, description: `Theatre booking for ${created.guests} guests. Total: \u20B9${created.totalAmount}. Created by: ${userId}`, phoneNumber: created.phoneNumber || null } });
      } catch {
      }
      await storage.logActivity(userId, "CREATE", "BOOKING", created.id, `Created booking ${created.customerName}`);
      res.status(201).json(created);
    } catch (error) {
      console.error("Error creating booking:", error);
      res.status(500).json({ message: "Failed to create booking" });
    }
  });
  app2.patch("/api/bookings/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      let phoneNumber = req.body.phoneNumber;
      if (phoneNumber !== void 0) {
        let originalPhone = String(phoneNumber).trim();
        phoneNumber = originalPhone;
        if (phoneNumber.startsWith("+91")) {
          phoneNumber = phoneNumber.substring(3).trim();
        }
        if (phoneNumber.startsWith("0")) {
          phoneNumber = phoneNumber.substring(1);
        }
        phoneNumber = phoneNumber.replace(/[\s\-\(\)\.]/g, "");
        if (!/^\d{10}$/.test(phoneNumber)) {
          let errorMessage = "Phone number must be exactly 10 digits";
          if (phoneNumber.length < 10) {
            errorMessage = "that particular booking has uneven phonennumber pls chek that";
          } else if (phoneNumber.length > 10) {
            errorMessage = `Phone number is too long (${phoneNumber.length} digits). Must be exactly 10 digits.`;
          }
          return res.status(400).json({
            message: "Invalid phone number format",
            details: errorMessage,
            suggestion: "Please enter a valid 10-digit phone number (e.g., 9876543210)"
          });
        }
      }
      const updateData = {
        guests: req.body.guests ? Number(req.body.guests) : void 0,
        phoneNumber,
        totalAmount: req.body.totalAmount ? Number(req.body.totalAmount) : void 0,
        cashAmount: req.body.cashAmount ? Number(req.body.cashAmount) : void 0,
        upiAmount: req.body.upiAmount ? Number(req.body.upiAmount) : void 0,
        snacksAmount: req.body.snacksAmount ? Number(req.body.snacksAmount) : void 0,
        snacksCash: req.body.snacksCash ? Number(req.body.snacksCash) : void 0,
        snacksUpi: req.body.snacksUpi ? Number(req.body.snacksUpi) : void 0,
        isEighteenPlus: req.body.isEighteenPlus !== void 0 ? req.body.isEighteenPlus : void 0,
        visited: req.body.visited !== void 0 ? req.body.visited : void 0,
        reasonNotEighteen: req.body.reasonNotEighteen !== void 0 ? req.body.reasonNotEighteen : void 0,
        reasonNotVisited: req.body.reasonNotVisited !== void 0 ? req.body.reasonNotVisited : void 0,
        customerName: req.body.customerName !== void 0 ? req.body.customerName : void 0
      };
      Object.keys(updateData).forEach((key) => {
        if (updateData[key] === void 0) {
          delete updateData[key];
        }
      });
      const updatedBooking = await storage.updateBooking(id, updateData);
      try {
        const calendarEvent = await storage.getCalendarEventByBookingId(id);
        if (calendarEvent && updatedBooking) {
          const phoneInfo = updatedBooking.phoneNumber ? ` Phone: ${updatedBooking.phoneNumber}.` : "";
          await storage.updateCalendarEvent(calendarEvent.id, {
            title: `${updatedBooking.theatreName} Booking - ${updatedBooking.guests} guests`,
            description: `Theatre booking for ${updatedBooking.guests} guests. Total: \u20B9${updatedBooking.totalAmount}.${phoneInfo} Updated by: ${userId}`
          });
          try {
            await sendWebhookNotification("update", {
              bookingId: id,
              eventData: {
                title: `${updatedBooking.theatreName} Booking - ${updatedBooking.guests} guests`,
                description: `Theatre booking for ${updatedBooking.guests} guests. Total: \u20B9${updatedBooking.totalAmount}.${phoneInfo} Updated by: ${userId}`,
                phoneNumber: updatedBooking.phoneNumber || null
              }
            });
          } catch {
          }
        }
      } catch (calendarError) {
        console.error("Failed to update calendar event:", calendarError);
      }
      await storage.logActivity(
        userId,
        "UPDATE",
        "BOOKING",
        id,
        `Updated booking details`
      );
      res.json(updatedBooking);
    } catch (error) {
      console.error("Error updating booking:", error);
      res.status(500).json({ message: "Failed to update booking" });
    }
  });
  app2.delete("/api/bookings/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const { reason, comment } = req.body;
      if (!reason) {
        return res.status(400).json({ message: "Reason for deletion is required" });
      }
      try {
        const calendarEvent = await storage.getCalendarEventByBookingId(id);
        if (calendarEvent) {
          await storage.deleteCalendarEvent(calendarEvent.id);
        }
        await sendWebhookNotification("delete", {
          bookingId: id,
          reason,
          comment,
          // include last-known phone for downstream cleanup (if present)
          phoneNumber: calendarEvent?.description?.match(/Phone:\s*(\+?\d+)/)?.[1] || null
        });
      } catch (calendarError) {
        console.error("Failed to delete calendar event:", calendarError);
      }
      await storage.deleteBooking(id);
      const logDetails = `Deleted booking - Reason: ${reason}${comment ? `, Comment: ${comment}` : ""}`;
      await storage.logActivity(userId, "DELETE", "BOOKING", id, logDetails);
      res.json({ success: true, message: "Booking deleted successfully" });
    } catch (error) {
      console.error("Error deleting booking:", error);
      res.status(500).json({ message: "Failed to delete booking" });
    }
  });
  app2.get("/api/admin/users", isAuthenticated, async (req, res) => {
    try {
      const currentUser = await storage.getUser(req.user.claims.sub);
      if (currentUser?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }
      const users2 = await storage.getAllUsers();
      res.json(users2);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });
  app2.patch(
    "/api/admin/users/:id/role",
    isAuthenticated,
    async (req, res) => {
      try {
        const currentUser = await storage.getUser(req.user.claims.sub);
        if (currentUser?.role !== "admin") {
          return res.status(403).json({ message: "Admin access required" });
        }
        const { id } = req.params;
        const { role } = req.body;
        if (!["admin", "employee"].includes(role)) {
          return res.status(400).json({ message: "Invalid role" });
        }
        const updatedUser = await storage.updateUserRole(id, role);
        await storage.logActivity(
          req.user.claims.sub,
          "UPDATE",
          "USER_ROLE",
          id,
          `Updated user role to ${role}`
        );
        res.json(updatedUser);
      } catch (error) {
        console.error("Error updating user role:", error);
        res.status(500).json({ message: "Failed to update user role" });
      }
    }
  );
  const httpServer = createServer(app2);
  return httpServer;
}
var init_routes = __esm({
  "server/routes.ts"() {
    "use strict";
    init_storage();
    init_devAuth();
    init_schema();
  }
});

// server/init-google-tokens.ts
var init_google_tokens_exports = {};
__export(init_google_tokens_exports, {
  initializeGoogleTokens: () => initializeGoogleTokens
});
async function initializeGoogleTokens() {
  try {
    const existingTokens = await storage.getGoogleToken();
    if (existingTokens && existingTokens.access_token) {
      console.log("Google tokens already exist in storage");
      return;
    }
    const accessToken = process.env.GOOGLE_ACCESS_TOKEN;
    const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
    const expiryDate = process.env.GOOGLE_TOKEN_EXPIRY_DATE;
    const tokenType = process.env.GOOGLE_TOKEN_TYPE;
    if (accessToken && refreshToken) {
      console.log("Initializing Google tokens from environment variables");
      await storage.setGoogleToken({
        access_token: accessToken,
        refresh_token: refreshToken,
        expiry_date: expiryDate && !isNaN(Number(expiryDate)) ? Number(expiryDate) : null,
        token_type: tokenType || "Bearer"
      });
      console.log("Google tokens initialized successfully from environment");
    } else {
      console.log("No Google tokens found in environment variables");
    }
  } catch (error) {
    console.error("Error initializing Google tokens:", error);
  }
}
var init_init_google_tokens = __esm({
  "server/init-google-tokens.ts"() {
    "use strict";
    init_storage();
  }
});

// server/index.ts
init_routes();
import "dotenv/config";
import express2 from "express";

// server/vite.ts
import express from "express";
import fs from "fs";
import path2 from "path";
import { createServer as createViteServer, createLogger } from "vite";

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
var vite_config_default = defineConfig({
  plugins: [
    react()
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets")
    }
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    host: "0.0.0.0",
    port: 5173,
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/vite.ts
import { nanoid } from "nanoid";
var viteLogger = createLogger();
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: serverOptions,
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path2.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html"
      );
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path2.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path2.resolve(distPath, "index.html"));
  });
}

// server/index.ts
init_db();
import path3 from "path";
import fs2 from "fs";
import { fileURLToPath } from "url";
try {
  const cwdEnv = path3.resolve(process.cwd(), ".env");
  const here = fileURLToPath(import.meta.url);
  const hereDir = path3.dirname(here);
  const distEnv = path3.resolve(hereDir, "..", ".env");
  const candidates = [cwdEnv, distEnv];
  const found = candidates.find((p) => fs2.existsSync(p));
  if (found) {
    console.log(`[env] expected from: ${found}`);
  } else {
    console.log(`[env] using default dotenv search (no explicit .env found)`);
  }
  console.log(`[env] GOOGLE_REVIEW_URL=${process.env.GOOGLE_REVIEW_URL || "<undefined>"}`);
  console.log(`[env] GOOGLE_PLACE_ID=${process.env.GOOGLE_PLACE_ID || "<undefined>"}`);
  console.log(`[env] REVIEW_OVERRIDE=${process.env.REVIEW_OVERRIDE || "<undefined>"}`);
  console.log(`[env] PLACE_ID=${process.env.PLACE_ID || "<undefined>"}`);
} catch {
}
var app = express2();
app.use(express2.json({ limit: "1mb" }));
app.use(express2.urlencoded({ extended: false }));
app.use((req, res, next) => {
  const start = Date.now();
  const path4 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path4.startsWith("/api")) {
      let logLine = `${req.method} ${path4} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    }
  });
  next();
});
(async () => {
  initializeDatabase();
  try {
    const { initializeGoogleTokens: initializeGoogleTokens2 } = await Promise.resolve().then(() => (init_init_google_tokens(), init_google_tokens_exports));
    await initializeGoogleTokens2();
  } catch (error) {
    console.warn("Failed to initialize Google tokens:", error);
  }
  try {
    const { registerWebhookRoutes: registerWebhookRoutes2 } = await Promise.resolve().then(() => (init_routes(), routes_exports));
    registerWebhookRoutes2(app);
  } catch {
  }
  const server = await registerRoutes(app);
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true
  }, () => {
    log(`serving on port ${port}`);
  });
  try {
    const { storage: storage2 } = await Promise.resolve().then(() => (init_storage(), storage_exports));
    storage2.notifyOverdueFeedbackFollowUps().catch(() => {
    });
    setInterval(() => {
      storage2.notifyOverdueFeedbackFollowUps().catch(() => {
      });
    }, 15 * 60 * 1e3);
  } catch {
  }
})();
