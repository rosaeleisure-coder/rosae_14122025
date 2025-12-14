/**
 * CDL Coupons Management Routes
 */

import type { Express, Response } from "express";
import crypto from "crypto";
import { db } from "./db";
import { isAuthenticated } from "./devAuth";
import { eq, and, desc, sql, gte, lte } from "drizzle-orm";
import {
  cdlCoupons,
  cdlCouponUsage,
  insertCdlCouponSchema,
} from "../shared/schema";

export function registerCDLCouponRoutes(app: Express) {
  // ========================================
  // COUPONS MANAGEMENT (Staff Only)
  // ========================================

  /**
   * GET /api/cdl/coupons
   * List all coupons
   */
  app.get(
    "/api/cdl/coupons",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const coupons = await db.query.cdlCoupons.findMany({
          orderBy: [desc(cdlCoupons.createdAt)],
        });

        res.json(coupons);
      } catch (error) {
        console.error("Error fetching coupons:", error);
        res.status(500).json({ error: "Failed to fetch coupons" });
      }
    },
  );

  /**
   * POST /api/cdl/coupons
   * Create a new coupon
   */
  app.post(
    "/api/cdl/coupons",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const userId = req.user?.claims?.sub;
        const data = insertCdlCouponSchema.parse(req.body);

        const couponId = crypto.randomUUID();
        await db
          .insert(cdlCoupons)
          .values({
            id: couponId,
            ...data,
            code: data.code.toUpperCase(),
            createdBy: userId,
          });

        const newCoupon = await db.query.cdlCoupons.findFirst({
          where: eq(cdlCoupons.id, couponId)
        });

        res.json(newCoupon);
      } catch (error: any) {
        console.error("Error creating coupon:", error);
        res
          .status(400)
          .json({ error: error.message || "Failed to create coupon" });
      }
    },
  );

  /**
   * PATCH /api/cdl/coupons/:id
   * Update a coupon
   */
  app.patch(
    "/api/cdl/coupons/:id",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { id } = req.params;
        const updates = req.body;

        if (updates.code) {
          updates.code = updates.code.toUpperCase();
        }

        await db
          .update(cdlCoupons)
          .set({ ...updates, updatedAt: sql`(CURRENT_TIMESTAMP)` })
          .where(eq(cdlCoupons.id, id));

        const updated = await db.query.cdlCoupons.findFirst({
          where: eq(cdlCoupons.id, id)
        });

        res.json(updated);
      } catch (error) {
        console.error("Error updating coupon:", error);
        res.status(500).json({ error: "Failed to update coupon" });
      }
    },
  );

  /**
   * DELETE /api/cdl/coupons/:id
   * Deactivate a coupon
   */
  app.delete(
    "/api/cdl/coupons/:id",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { id } = req.params;

        await db
          .update(cdlCoupons)
          .set({ isActive: false })
          .where(eq(cdlCoupons.id, id));

        res.json({ success: true, message: "Coupon deactivated" });
      } catch (error) {
        console.error("Error deactivating coupon:", error);
        res.status(500).json({ error: "Failed to deactivate coupon" });
      }
    },
  );

  /**
   * GET /api/cdl/coupons/:id/usage
   * Get coupon usage statistics
   */
  app.get(
    "/api/cdl/coupons/:id/usage",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { id } = req.params;

        const usageRecords = await db.query.cdlCouponUsage.findMany({
          where: eq(cdlCouponUsage.couponId, id),
          orderBy: [desc(cdlCouponUsage.usedAt)],
          with: {
            submission: true,
            booking: true,
          },
        });

        res.json(usageRecords);
      } catch (error) {
        console.error("Error fetching coupon usage:", error);
        res.status(500).json({ error: "Failed to fetch coupon usage" });
      }
    },
  );

  console.log("CDL coupon routes registered successfully");
}
