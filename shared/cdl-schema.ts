
/**
 * CDL (Custom Dynamic Link) Feature Schema - PostgreSQL Version
 */

import { sql, relations } from "drizzle-orm";
import {
    mysqlTable,
    text,
    int,
    double,
    boolean,
    timestamp,
    varchar,
} from "drizzle-orm/mysql-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { bookings, users } from "./schema";

// ========================================
// CDL Links - One unique link per booking
// ========================================
export const cdlLinks = mysqlTable(
    "cdl_links",
    {
        id: varchar("id", { length: 255 }).primaryKey(),
        token: text("token").notNull().unique(), // 32-char random string for URL
        bookingId: text("booking_id")
            .notNull()
            .unique()
            .references(() => bookings.id), // One link per booking
        bookingDate: text("booking_date"), // Synced from booking date for display

        // Points allocation (complementary credits in rupees)
        cakePoints: double("cake_points").notNull().default(0),
        themePoints: double("theme_points").notNull().default(0),
        decorationPoints: double("decoration_points").notNull().default(0),
        totalPoints: double("total_points").notNull().default(0), // Sum of all points

        status: text("status").notNull().default("active"), // active | completed | cancelled

        createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
        createdAt: timestamp("created_at").defaultNow(),
        updatedAt: timestamp("updated_at").defaultNow(),
    }
);

// ========================================
// CDL Themes - Master data
// ========================================
export const cdlThemes = mysqlTable("cdl_themes", {
    id: varchar("id", { length: 255 }).primaryKey(),
    name: text("name").notNull(),
    description: text("description"),
    imageUrl: text("image_url"), // Single image
    price: double("price").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),

    // Analytics
    selectionCount: int("selection_count").notNull().default(0), // Track popularity

    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// ========================================
// CDL Cakes - Master data
// ========================================
export const cdlCakes = mysqlTable("cdl_cakes", {
    id: varchar("id", { length: 255 }).primaryKey(),
    name: text("name").notNull(),
    category: text("category").notNull().default("normal"), // normal | premium
    description: text("description"),
    images: text("images"), // JSON array ["url1", "url2", "url3"] - Legacy field
    imageUrl: text("image_url"), // Single image URL
    price: double("price").notNull().default(0), // Legacy base price

    // Weight-specific pricing
    price500gm: double("price_500gm"), // Price for 500gm cake
    price1000gm: double("price_1000gm"), // Price for 1kg cake

    isActive: boolean("is_active").notNull().default(true),

    // Analytics
    selectionCount: int("selection_count").notNull().default(0),

    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// ========================================
// CDL Decorations - Master data
// ========================================
export const cdlDecorations = mysqlTable("cdl_decorations", {
    id: varchar("id", { length: 255 }).primaryKey(),
    name: text("name").notNull(),
    category: text("category").notNull().default("other"), // balloons | lights | flowers | props | other
    description: text("description"),
    images: text("images"), // JSON array ["url1", "url2"] - Legacy field
    imageUrl: text("image_url"), // Single image URL
    price: double("price").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),

    // Analytics
    selectionCount: int("selection_count").notNull().default(0),

    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// ========================================
// CDL Submissions - Customer selections
// ========================================
export const cdlSubmissions = mysqlTable(
    "cdl_submissions",
    {
        id: varchar("id", { length: 255 }).primaryKey(),
        cdlLinkId: text("cdl_link_id")
            .notNull()
            .references(() => cdlLinks.id),
        bookingId: text("booking_id")
            .notNull()
            .references(() => bookings.id),

        // Customer info
        customerName: text("customer_name").notNull(),
        customerPhone: text("customer_phone").notNull(),

        // Theme selection
        selectedThemeId: varchar("selected_theme_id", { length: 255 }).references(() => cdlThemes.id),
        selectedThemePrice: double("selected_theme_price").notNull().default(0),
        themePointsUsed: double("theme_points_used").notNull().default(0),

        // Cakes selection (JSON array)
        selectedCakes: text("selected_cakes"), // [{cdl_cake_id, name, price, qty, images}]
        cakesSubtotal: double("cakes_subtotal").notNull().default(0),
        cakePointsUsed: double("cake_points_used").notNull().default(0),

        // Decorations selection (JSON array)
        selectedDecorations: text("selected_decorations"), // [{cdl_decoration_id, name, price, qty}]
        decorationsSubtotal: double("decorations_subtotal").notNull().default(0),
        decorationPointsUsed: double("decoration_points_used").notNull().default(0),

        // Custom requests
        customRequests: text("custom_requests"),
        customImages: text("custom_images"), // JSON array ["url1", "url2"]

        // Financial breakdown
        totalPointsUsed: double("total_points_used").notNull().default(0),
        subtotalAmount: double("subtotal_amount").notNull().default(0), // Before points & coupon
        couponDiscount: double("coupon_discount").notNull().default(0),
        finalAmountToPay: double("final_amount_to_pay").notNull().default(0), // After points & coupon

        // Payment tracking
        paymentStatus: text("payment_status").notNull().default("pending"), // pending | completed | failed | free
        paymentId: text("payment_id"), // From gateway or UPI transaction ID
        paymentMethod: text("payment_method"), // online | cash | upi | gpay | phonepe | paytm
        paymentCompletedAt: text("payment_completed_at"),

        submittedAt: timestamp("submitted_at").defaultNow(),
        createdAt: timestamp("created_at").defaultNow(),
        updatedAt: timestamp("updated_at").defaultNow(),
    }
);

// ========================================
// CDL Coupons - Discount codes
// ========================================
export const cdlCoupons = mysqlTable(
    "cdl_coupons",
    {
        id: varchar("id", { length: 255 }).primaryKey(),
        code: text("code").notNull().unique(), // SUMMER20, BIRTHDAY50
        discountType: text("discount_type").notNull().default("percentage"), // percentage | fixed
        discountValue: double("discount_value").notNull(), // 20 (for 20%) or 500 (for ₹500 off)
        minOrderAmount: double("min_order_amount"), // Minimum order value to apply
        maxDiscount: double("max_discount"), // Max discount cap for percentage type
        validFrom: text("valid_from").notNull(),
        validUntil: text("valid_until").notNull(),
        usageLimit: int("usage_limit"), // null = unlimited
        usedCount: int("used_count").notNull().default(0),
        isActive: boolean("is_active").notNull().default(true),

        createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
        createdAt: timestamp("created_at").defaultNow(),
        updatedAt: timestamp("updated_at").defaultNow(),
    }
);

// ========================================
// CDL Coupon Usage Tracking
// ========================================
export const cdlCouponUsage = mysqlTable("cdl_coupon_usage", {
    id: varchar("id", { length: 255 }).primaryKey(),
    couponId: text("coupon_id")
        .notNull()
        .references(() => cdlCoupons.id),
    submissionId: text("submission_id")
        .notNull()
        .references(() => cdlSubmissions.id),
    bookingId: text("booking_id")
        .notNull()
        .references(() => bookings.id),
    discountApplied: double("discount_applied").notNull(),
    usedAt: timestamp("used_at").defaultNow(),
});

// ========================================
// CDL Testimonials - Customer Reviews
// ========================================
export const cdlTestimonials = mysqlTable("cdl_testimonials", {
    id: varchar("id", { length: 255 }).primaryKey(),
    submissionId: varchar("submission_id", { length: 255 }).references(() => cdlSubmissions.id),
    bookingId: text("booking_id")
        .notNull()
        .references(() => bookings.id),

    // Customer info
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone"),

    // Ratings
    rating: int("rating").notNull(), // Overall 1-5
    themeRating: int("theme_rating"),
    cakeRating: int("cake_rating"),
    decorationRating: int("decoration_rating"),

    reviewText: text("review_text"),
    images: text("images"), // JSON array of customer photos

    // Moderation
    isApproved: boolean("is_approved")
        .notNull()
        .default(false),
    isFeatured: boolean("is_featured")
        .notNull()
        .default(false),

    approvedBy: varchar("approved_by", { length: 255 }).references(() => users.id),
    approvedAt: text("approved_at"),
    createdAt: timestamp("created_at").defaultNow(),
});

// ========================================
// CDL Gallery - Inspiration Gallery
// ========================================
export const cdlGallery = mysqlTable("cdl_gallery", {
    id: varchar("id", { length: 255 }).primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    themeId: varchar("theme_id", { length: 255 }).references(() => cdlThemes.id),
    images: text("images").notNull(), // JSON array ["url1", "url2", "url3"]
    tags: text("tags"), // JSON array ["romantic", "birthday", "luxury"]

    isFeatured: boolean("is_featured")
        .notNull()
        .default(false),
    viewCount: int("view_count").notNull().default(0),

    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});

// ========================================
// Zod Schemas for Validation
// ========================================

// CDL Links
export const insertCdlLinkSchema = createInsertSchema(cdlLinks, {
    cakePoints: z.number().min(0),
    themePoints: z.number().min(0),
    decorationPoints: z.number().min(0),
    totalPoints: z.number().min(0),
}).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCdlLink = z.infer<typeof insertCdlLinkSchema>;
export type CdlLink = typeof cdlLinks.$inferSelect;

// CDL Themes
export const insertCdlThemeSchema = createInsertSchema(cdlThemes, {
    name: z.string().min(1).max(100),
    price: z.number().min(0),
}).omit({ id: true, createdBy: true, createdAt: true, updatedAt: true });
export type InsertCdlTheme = z.infer<typeof insertCdlThemeSchema>;
export type CdlTheme = typeof cdlThemes.$inferSelect;

// CDL Cakes
export const insertCdlCakeSchema = createInsertSchema(cdlCakes, {
    name: z.string().min(1).max(100),
    category: z.enum(["normal", "premium"]),
    price: z.number().min(0),
}).omit({ id: true, createdBy: true, createdAt: true, updatedAt: true });
export type InsertCdlCake = z.infer<typeof insertCdlCakeSchema>;
export type CdlCake = typeof cdlCakes.$inferSelect;

// CDL Decorations
export const insertCdlDecorationSchema = createInsertSchema(cdlDecorations, {
    name: z.string().min(1).max(100),
    category: z.enum(["balloons", "lights", "flowers", "props", "other"]),
    price: z.number().min(0),
    isActive: z.boolean().optional().default(true),
}).omit({ id: true, createdBy: true, createdAt: true, updatedAt: true });
export type InsertCdlDecoration = z.infer<typeof insertCdlDecorationSchema>;
export type CdlDecoration = typeof cdlDecorations.$inferSelect;

// CDL Submissions
export const insertCdlSubmissionSchema = createInsertSchema(cdlSubmissions, {
    customerName: z.string().min(1).max(100),
    customerPhone: z.string().min(10).max(15),
    finalAmountToPay: z.number().min(0),
}).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCdlSubmission = z.infer<typeof insertCdlSubmissionSchema>;
export type CdlSubmission = typeof cdlSubmissions.$inferSelect;

// CDL Coupons
export const insertCdlCouponSchema = createInsertSchema(cdlCoupons, {
    code: z.string().min(3).max(20).toUpperCase(),
    discountType: z.enum(["percentage", "fixed"]),
    discountValue: z.number().min(0),
}).omit({ id: true, createdBy: true, createdAt: true, updatedAt: true });
export type InsertCdlCoupon = z.infer<typeof insertCdlCouponSchema>;
export type CdlCoupon = typeof cdlCoupons.$inferSelect;

// CDL Testimonials
export const insertCdlTestimonialSchema = createInsertSchema(cdlTestimonials, {
    customerName: z.string().min(1).max(100),
    rating: z.number().min(1).max(5),
    reviewText: z.string().optional(),
}).omit({ id: true, createdAt: true });
export type InsertCdlTestimonial = z.infer<typeof insertCdlTestimonialSchema>;
export type CdlTestimonial = typeof cdlTestimonials.$inferSelect;

// CDL Gallery
export const insertCdlGallerySchema = createInsertSchema(cdlGallery, {
    title: z.string().min(1).max(200),
    images: z.string(), // JSON string
}).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCdlGallery = z.infer<typeof insertCdlGallerySchema>;
export type CdlGallery = typeof cdlGallery.$inferSelect;

// ========================================
// Relations
// ========================================

export const cdlLinksRelations = relations(cdlLinks, ({ one }) => ({
    booking: one(bookings, {
        fields: [cdlLinks.bookingId],
        references: [bookings.id],
    }),
}));

export const cdlSubmissionsRelations = relations(cdlSubmissions, ({ one }) => ({
    booking: one(bookings, {
        fields: [cdlSubmissions.bookingId],
        references: [bookings.id],
    }),
    cdlLink: one(cdlLinks, {
        fields: [cdlSubmissions.cdlLinkId],
        references: [cdlLinks.id],
    }),
    selectedTheme: one(cdlThemes, {
        fields: [cdlSubmissions.selectedThemeId],
        references: [cdlThemes.id],
    }),
}));
