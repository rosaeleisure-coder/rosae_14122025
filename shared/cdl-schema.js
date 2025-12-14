import { relations } from "drizzle-orm";
import { mysqlTable, text, int, double, boolean, timestamp, varchar, } from "drizzle-orm/mysql-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { bookings, users } from "./schema";
export const cdlLinks = mysqlTable("cdl_links", {
    id: varchar("id", { length: 255 }).primaryKey(),
    token: text("token").notNull().unique(),
    bookingId: text("booking_id")
        .notNull()
        .unique()
        .references(() => bookings.id),
    bookingDate: text("booking_date"),
    cakePoints: double("cake_points").notNull().default(0),
    themePoints: double("theme_points").notNull().default(0),
    decorationPoints: double("decoration_points").notNull().default(0),
    totalPoints: double("total_points").notNull().default(0),
    status: text("status").notNull().default("active"),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});
export const cdlThemes = mysqlTable("cdl_themes", {
    id: varchar("id", { length: 255 }).primaryKey(),
    name: text("name").notNull(),
    description: text("description"),
    imageUrl: text("image_url"),
    price: double("price").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    selectionCount: int("selection_count").notNull().default(0),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});
export const cdlCakes = mysqlTable("cdl_cakes", {
    id: varchar("id", { length: 255 }).primaryKey(),
    name: text("name").notNull(),
    category: text("category").notNull().default("normal"),
    description: text("description"),
    images: text("images"),
    imageUrl: text("image_url"),
    price: double("price").notNull().default(0),
    price500gm: double("price_500gm"),
    price1000gm: double("price_1000gm"),
    isActive: boolean("is_active").notNull().default(true),
    selectionCount: int("selection_count").notNull().default(0),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});
export const cdlDecorations = mysqlTable("cdl_decorations", {
    id: varchar("id", { length: 255 }).primaryKey(),
    name: text("name").notNull(),
    category: text("category").notNull().default("other"),
    description: text("description"),
    images: text("images"),
    imageUrl: text("image_url"),
    price: double("price").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    selectionCount: int("selection_count").notNull().default(0),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});
export const cdlSubmissions = mysqlTable("cdl_submissions", {
    id: varchar("id", { length: 255 }).primaryKey(),
    cdlLinkId: text("cdl_link_id")
        .notNull()
        .references(() => cdlLinks.id),
    bookingId: text("booking_id")
        .notNull()
        .references(() => bookings.id),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    selectedThemeId: varchar("selected_theme_id", { length: 255 }).references(() => cdlThemes.id),
    selectedThemePrice: double("selected_theme_price").notNull().default(0),
    themePointsUsed: double("theme_points_used").notNull().default(0),
    selectedCakes: text("selected_cakes"),
    cakesSubtotal: double("cakes_subtotal").notNull().default(0),
    cakePointsUsed: double("cake_points_used").notNull().default(0),
    selectedDecorations: text("selected_decorations"),
    decorationsSubtotal: double("decorations_subtotal").notNull().default(0),
    decorationPointsUsed: double("decoration_points_used").notNull().default(0),
    customRequests: text("custom_requests"),
    customImages: text("custom_images"),
    totalPointsUsed: double("total_points_used").notNull().default(0),
    subtotalAmount: double("subtotal_amount").notNull().default(0),
    couponDiscount: double("coupon_discount").notNull().default(0),
    finalAmountToPay: double("final_amount_to_pay").notNull().default(0),
    paymentStatus: text("payment_status").notNull().default("pending"),
    paymentId: text("payment_id"),
    paymentMethod: text("payment_method"),
    paymentCompletedAt: text("payment_completed_at"),
    submittedAt: timestamp("submitted_at").defaultNow(),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});
export const cdlCoupons = mysqlTable("cdl_coupons", {
    id: varchar("id", { length: 255 }).primaryKey(),
    code: text("code").notNull().unique(),
    discountType: text("discount_type").notNull().default("percentage"),
    discountValue: double("discount_value").notNull(),
    minOrderAmount: double("min_order_amount"),
    maxDiscount: double("max_discount"),
    validFrom: text("valid_from").notNull(),
    validUntil: text("valid_until").notNull(),
    usageLimit: int("usage_limit"),
    usedCount: int("used_count").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});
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
export const cdlTestimonials = mysqlTable("cdl_testimonials", {
    id: varchar("id", { length: 255 }).primaryKey(),
    submissionId: varchar("submission_id", { length: 255 }).references(() => cdlSubmissions.id),
    bookingId: text("booking_id")
        .notNull()
        .references(() => bookings.id),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone"),
    rating: int("rating").notNull(),
    themeRating: int("theme_rating"),
    cakeRating: int("cake_rating"),
    decorationRating: int("decoration_rating"),
    reviewText: text("review_text"),
    images: text("images"),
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
export const cdlGallery = mysqlTable("cdl_gallery", {
    id: varchar("id", { length: 255 }).primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    themeId: varchar("theme_id", { length: 255 }).references(() => cdlThemes.id),
    images: text("images").notNull(),
    tags: text("tags"),
    isFeatured: boolean("is_featured")
        .notNull()
        .default(false),
    viewCount: int("view_count").notNull().default(0),
    createdBy: varchar("created_by", { length: 255 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
});
export const insertCdlLinkSchema = createInsertSchema(cdlLinks).omit({
    id: true,
    createdAt: true,
    updatedAt: true
});
export const insertCdlThemeSchema = createInsertSchema(cdlThemes).omit({
    id: true,
    createdBy: true,
    createdAt: true,
    updatedAt: true
});
export const insertCdlCakeSchema = createInsertSchema(cdlCakes).omit({
    id: true,
    createdBy: true,
    createdAt: true,
    updatedAt: true
});
export const insertCdlDecorationSchema = createInsertSchema(cdlDecorations).omit({
    id: true,
    createdBy: true,
    createdAt: true,
    updatedAt: true
}).extend({
    isActive: z.boolean().optional().default(true),
});
export const insertCdlSubmissionSchema = createInsertSchema(cdlSubmissions).omit({
    id: true,
    createdAt: true,
    updatedAt: true
});
export const insertCdlCouponSchema = createInsertSchema(cdlCoupons).omit({
    id: true,
    createdBy: true,
    createdAt: true,
    updatedAt: true
});
export const insertCdlTestimonialSchema = createInsertSchema(cdlTestimonials).omit({
    id: true,
    createdAt: true
});
export const insertCdlGallerySchema = createInsertSchema(cdlGallery).omit({
    id: true,
    createdAt: true,
    updatedAt: true
});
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
export { bookings, users } from "./schema";
//# sourceMappingURL=cdl-schema.js.map