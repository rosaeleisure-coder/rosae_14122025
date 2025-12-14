/**
 * CDL Public Routes - Customer-facing API endpoints
 *
 * These endpoints are PUBLIC (no authentication required)
 * Used by customers to interact with their CDL links
 */

import type { Express, Request, Response } from "express";
import { db } from "./db";
import { subscribeBookingCredits } from "./cdl-events";
import { eq, and, desc, sql, lte, gte } from "drizzle-orm";
import {
  cdlLinks,
  cdlThemes,
  cdlCakes,
  cdlDecorations,
  cdlSubmissions,
  cdlCoupons,
  cdlCouponUsage,
  cdlTestimonials,
  cdlGallery,
  bookings,
  insertCdlSubmissionSchema,
  insertCdlTestimonialSchema,
} from "../shared/schema";

export function registerCDLPublicRoutes(app: Express) {
  // ========================================
  // 1. GET /api/cdl/public/:token
  // Load CDL link data by token
  // ========================================
  app.get("/api/cdl/public/:token", async (req: Request, res: Response) => {
    try {
      const { token } = req.params;

      if (!token) {
        return res.status(400).json({ error: "Token is required" });
      }

      console.log(`[CDL] Looking for CDL link with token: ${token}`);
      console.log(`[CDL] db.query has cdlLinks?`, !!db.query.cdlLinks);

      // Find CDL link by token
      const cdlLink = await db.query.cdlLinks.findFirst({
        where: eq(cdlLinks.token, token),
      });

      console.log(
        `[CDL] Found CDL link:`,
        cdlLink ? `Yes (ID: ${cdlLink.id})` : "No",
      );

      if (!cdlLink) {
        return res.status(404).json({ error: "CDL link not found" });
      }

      // IMPORTANT: Always treat links as active regardless of status
      // This ensures links never expire and can always be accessed
      // Original check was commented out to fix expiration issues

      // Get booking information
      const booking = await db.query.bookings.findFirst({
        where: eq(bookings.id, cdlLink.bookingId),
      });

      if (!booking) {
        return res.status(404).json({ error: "Booking not found" });
      }

      // Check if already completed
      if (booking.cdlCompleted) {
        return res.status(400).json({
          error: "This CDL link has already been completed",
          submissionId: booking.cdlSubmissionId,
        });
      }

      // Get active themes, cakes, and decorations
      // Always fetch all items first, then filter in JavaScript to ensure compatibility
      // This handles any boolean type inconsistencies in the database
      const allThemes = await db.select().from(cdlThemes);
      console.log(`[CDL] Total themes in DB: ${allThemes.length}`);

      // Filter active themes with robust boolean checking
      const verifiedActiveThemes = allThemes
        .filter((t: any) => {
          // Handle all possible boolean representations
          const isActiveValue = t.isActive;
          const isActive = isActiveValue === true ||
            isActiveValue === 1 ||
            isActiveValue === '1' ||
            String(isActiveValue).toLowerCase() === 'true' ||
            (typeof isActiveValue === 'boolean' && isActiveValue === true);

          if (!isActive) {
            console.log(`[CDL] Theme "${t.name}" (ID: ${t.id}) is inactive. Value: ${isActiveValue}, Type: ${typeof isActiveValue}`);
          }
          return isActive;
        })
        .map((t: any) => ({
          ...t,
          isActive: true, // Normalize to true for all items in this list
        }))
        .sort((a, b) => (b.selectionCount || 0) - (a.selectionCount || 0)); // Sort by selection count

      console.log(`[CDL] Found ${verifiedActiveThemes.length} active themes out of ${allThemes.length} total`);

      // Always fetch all items first, then filter in JavaScript
      const allCakes = await db.select().from(cdlCakes);
      console.log(`[CDL] Total cakes in DB: ${allCakes.length}`);

      // Filter active cakes with robust boolean checking
      const verifiedActiveCakes = allCakes
        .filter((c: any) => {
          // Handle all possible boolean representations
          const isActiveValue = c.isActive;
          const isActive = isActiveValue === true ||
            isActiveValue === 1 ||
            isActiveValue === '1' ||
            String(isActiveValue).toLowerCase() === 'true' ||
            (typeof isActiveValue === 'boolean' && isActiveValue === true);

          if (!isActive) {
            console.log(`[CDL] Cake "${c.name}" (ID: ${c.id}) is inactive. Value: ${isActiveValue}, Type: ${typeof isActiveValue}`);
          }
          return isActive;
        })
        .map((c: any) => ({
          ...c,
          isActive: true, // Normalize to true for all items in this list
        }))
        .sort((a, b) => (b.selectionCount || 0) - (a.selectionCount || 0)); // Sort by selection count

      console.log(`[CDL] Found ${verifiedActiveCakes.length} active cakes out of ${allCakes.length} total`);

      // Always fetch all items first, then filter in JavaScript
      const allDecorations = await db.select().from(cdlDecorations);
      console.log(`[CDL] Total decorations in DB: ${allDecorations.length}`);

      // Filter active decorations with robust boolean checking
      const verifiedActiveDecorations = allDecorations
        .filter((d: any) => {
          // Handle all possible boolean representations
          const isActiveValue = d.isActive;
          const isActive = isActiveValue === true ||
            isActiveValue === 1 ||
            isActiveValue === '1' ||
            String(isActiveValue).toLowerCase() === 'true' ||
            (typeof isActiveValue === 'boolean' && isActiveValue === true);

          if (!isActive) {
            console.log(`[CDL] Decoration "${d.name}" (ID: ${d.id}) is inactive. Value: ${isActiveValue}, Type: ${typeof isActiveValue}`);
          }
          return isActive;
        })
        .map((d: any) => ({
          ...d,
          isActive: true, // Normalize to true for all items in this list
        }))
        .sort((a, b) => (b.selectionCount || 0) - (a.selectionCount || 0)); // Sort by selection count

      console.log(`[CDL] Found ${verifiedActiveDecorations.length} active decorations out of ${allDecorations.length} total`);

      // Compute "available" credits to expose to the public UI.
      // Current model: credits are stored on the CDL link and the link is one-time use.
      // We expose both total and per-category credits for the client UI.
      const availableCredits = {
        total: Number(cdlLink.totalPoints || 0),
        cake: Number(cdlLink.cakePoints || 0),
        theme: Number(cdlLink.themePoints || 0),
        decoration: Number(cdlLink.decorationPoints || 0),
      };

      // prevent caches from serving stale credits
      res.set("Cache-Control", "no-store");
      res.json({
        success: true,
        booking: {
          id: booking.id,
          customerName: booking.customerName,
          phoneNumber: booking.phoneNumber,
          theatreName: booking.theatreName,
          timeSlot: booking.timeSlot,
          bookingDate: booking.bookingDate,
          guests: booking.guests,
        },
        // Backward compatible: existing consumers can read from points
        points: {
          cakePoints: availableCredits.cake,
          themePoints: availableCredits.theme,
          decorationPoints: availableCredits.decoration,
          totalPoints: availableCredits.total,
        },
        // New fields for UI clarity
        availableCredits,
        themes: verifiedActiveThemes,
        cakes: verifiedActiveCakes,
        decorations: verifiedActiveDecorations,
      });
    } catch (error) {
      console.error("Error loading CDL data:", error);
      res.status(500).json({ error: "Failed to load CDL data" });
    }
  });

  // ========================================
  // 2. GET /api/cdl/public/:token/events (SSE for credits updates)
  // ========================================
  app.get("/api/cdl/public/:token/events", async (req: Request, res: Response) => {
    try {
      const { token } = req.params;
      const cdlLink = await db.query.cdlLinks.findFirst({ where: eq(cdlLinks.token, token) });
      if (!cdlLink) return res.status(404).end();
      subscribeBookingCredits(req, res, cdlLink.bookingId);
    } catch (e) {
      try { res.status(500).end(); } catch { }
    }
  });

  // ========================================
  // 3. POST /api/cdl/public/:token/submit
  // Submit customer selections
  // ========================================
  app.post(
    "/api/cdl/public/:token/submit",
    async (req: Request, res: Response) => {
      try {
        const { token } = req.params;
        const {
          customerName,
          customerPhone,
          selectedTheme,
          selectedCakes,
          selectedDecorations,
          customRequests,
          customImages,
          couponCode,
        } = req.body;

        // Validate token
        const cdlLink = await db.query.cdlLinks.findFirst({
          where: eq(cdlLinks.token, token),
        });

        if (!cdlLink) {
          return res.status(400).json({ error: "Invalid CDL link" });
        }

        // IMPORTANT: Always treat links as active regardless of status
        // This ensures links never expire and can always be accessed
        // We've completely removed the status check to fix expiration issues

        // Get booking
        const booking = await db.query.bookings.findFirst({
          where: eq(bookings.id, cdlLink.bookingId),
        });

        if (!booking) {
          return res.status(404).json({ error: "Booking not found" });
        }

        if (booking.cdlCompleted) {
          return res
            .status(400)
            .json({ error: "CDL already completed for this booking" });
        }

        // Calculate theme costs
        let selectedThemePrice = 0;
        let themePointsUsed = 0;
        let selectedThemeId = null;

        if (selectedTheme?.id) {
          const theme = await db.query.cdlThemes.findFirst({
            where: eq(cdlThemes.id, selectedTheme.id),
          });

          if (theme && theme.isActive) {
            selectedThemeId = theme.id;
            selectedThemePrice = theme.price;
            themePointsUsed = Math.min(selectedThemePrice, cdlLink.themePoints);
          }
        }

        // Calculate cakes costs and enrich data
        let cakesSubtotal = 0;
        let cakePointsUsed = 0;
        const cakesData = [];

        // Helper for robust active check
        const isItemActive = (val: any) => {
          return val === true ||
            val === 1 ||
            val === '1' ||
            String(val).toLowerCase() === 'true' ||
            (typeof val === 'boolean' && val === true);
        };

        for (const cakeItem of selectedCakes || []) {
          const cake = await db.query.cdlCakes.findFirst({
            where: eq(cdlCakes.id, cakeItem.id),
          });

          // Use robust check
          if (cake && isItemActive(cake.isActive)) {
            const quantity = cakeItem.quantity || 1;

            // Calculate price based on weight
            let itemPrice = cake.price;

            if (cakeItem.weight) {
              // First, try to use weight-specific prices from database
              if (cakeItem.weight === '500gm' && cake.price500gm != null) {
                itemPrice = cake.price500gm;
              } else if ((cakeItem.weight === '1000gm' || cakeItem.weight === '1kg') && cake.price1000gm != null) {
                itemPrice = cake.price1000gm;
              } else {
                // Fallback to formula if specific prices not set
                const basePrice = cake.price;
                const isPremium = cake.category === 'premium';

                if (cakeItem.weight === '500gm') {
                  if (isPremium) itemPrice = basePrice - 100;
                  else itemPrice = basePrice - 50;
                } else if (cakeItem.weight === '1000gm' || cakeItem.weight === '1kg') {
                  if (isPremium) itemPrice = basePrice + 100;
                  else itemPrice = basePrice + 50;
                }

                // Ensure price doesn't go below 0
                itemPrice = Math.max(0, itemPrice);
              }
            }

            cakesSubtotal += itemPrice * quantity;

            // Store enriched data with name, price, weight, nameOnCake, and other details
            cakesData.push({
              id: cake.id,
              name: cake.name,
              price: itemPrice, // Use calculated price
              quantity: quantity,
              qty: quantity, // alias for UI that expects 'qty'
              weight: cakeItem.weight || null,
              weightUnit: cakeItem.weightUnit || null,
              nameOnCake: cakeItem.nameOnCake || null,
              category: cake.category,
              imageUrl: cake.imageUrl,
            });
          } else {
            console.warn(`[CDL Submit] Cake skipped: ${cakeItem.id} (Found: ${!!cake}, Active: ${cake?.isActive})`);
          }
        }
        cakePointsUsed = Math.min(cakesSubtotal, cdlLink.cakePoints);

        // Calculate decorations costs and enrich data
        let decorationsSubtotal = 0;
        let decorationPointsUsed = 0;
        const decorationsData = [];

        for (const decoItem of selectedDecorations || []) {
          const decoration = await db.query.cdlDecorations.findFirst({
            where: eq(cdlDecorations.id, decoItem.id),
          });

          // Use robust check
          if (decoration && isItemActive(decoration.isActive)) {
            const quantity = decoItem.quantity || 1;
            decorationsSubtotal += decoration.price * quantity;

            // Store enriched data with name, price, and other details
            decorationsData.push({
              id: decoration.id,
              name: decoration.name,
              price: decoration.price,
              quantity: quantity,
              qty: quantity, // alias for UI that expects 'qty'
              category: decoration.category,
              imageUrl: decoration.imageUrl,
            });
          } else {
            console.warn(`[CDL Submit] Decoration skipped: ${decoItem.id} (Found: ${!!decoration}, Active: ${decoration?.isActive})`);
          }
        }
        decorationPointsUsed = Math.min(
          decorationsSubtotal,
          cdlLink.decorationPoints,
        );

        // Calculate totals
        const totalPointsUsed =
          themePointsUsed + cakePointsUsed + decorationPointsUsed;
        const subtotalAmount =
          selectedThemePrice + cakesSubtotal + decorationsSubtotal;
        let couponDiscount = 0;
        let couponId = null;

        // Apply coupon if provided
        if (couponCode) {
          const coupon = await db.query.cdlCoupons.findFirst({
            where: and(
              eq(cdlCoupons.code, couponCode.toUpperCase()),
              eq(cdlCoupons.isActive, true),
            ),
          });

          if (coupon) {
            const now = new Date().toISOString();
            if (now >= coupon.validFrom && now <= coupon.validUntil) {
              if (!coupon.usageLimit || coupon.usedCount < coupon.usageLimit) {
                const amountAfterPoints = subtotalAmount - totalPointsUsed;

                if (
                  !coupon.minOrderAmount ||
                  amountAfterPoints >= coupon.minOrderAmount
                ) {
                  if (coupon.discountType === "percentage") {
                    couponDiscount =
                      (amountAfterPoints * coupon.discountValue) / 100;
                    if (coupon.maxDiscount) {
                      couponDiscount = Math.min(
                        couponDiscount,
                        coupon.maxDiscount,
                      );
                    }
                  } else {
                    couponDiscount = coupon.discountValue;
                  }
                  couponId = coupon.id;
                }
              }
            }
          }
        }

        const finalAmountToPay = Math.max(
          0,
          subtotalAmount - totalPointsUsed - couponDiscount,
        );

        const submissionId = crypto.randomUUID();
        await db
          .insert(cdlSubmissions)
          .values({
            id: submissionId,
            cdlLinkId: cdlLink.id,
            bookingId: booking.id,
            customerName,
            customerPhone,
            selectedThemeId,
            selectedThemePrice,
            themePointsUsed,
            selectedCakes: JSON.stringify(cakesData),
            cakesSubtotal,
            cakePointsUsed,
            selectedDecorations: JSON.stringify(decorationsData),
            decorationsSubtotal,
            decorationPointsUsed,
            customRequests,
            customImages: customImages ? JSON.stringify(customImages) : null,
            totalPointsUsed,
            subtotalAmount,
            couponDiscount,
            finalAmountToPay,
            paymentStatus: finalAmountToPay === 0 ? "free" : "pending",
          });

        const newSubmission = await db.query.cdlSubmissions.findFirst({
          where: eq(cdlSubmissions.id, submissionId)
        });

        // Update CDL link status
        await db
          .update(cdlLinks)
          .set({
            status: "completed",
            updatedAt: sql`(CURRENT_TIMESTAMP)`,
          })
          .where(eq(cdlLinks.id, cdlLink.id));

        // Update booking
        await db
          .update(bookings)
          .set({
            cdlCompleted: true,
            cdlSubmissionId: newSubmission?.id,
            updatedAt: sql`(CURRENT_TIMESTAMP)`,
          })
          .where(eq(bookings.id, booking.id));

        // Record coupon usage if applied
        if (couponId) {
          await db.insert(cdlCouponUsage).values({
            id: crypto.randomUUID(),
            couponId,
            submissionId: newSubmission?.id,
            bookingId: booking.id,
            discountApplied: couponDiscount,
          });

          // Increment coupon usage count
          await db
            .update(cdlCoupons)
            .set({
              usedCount: sql`${cdlCoupons.usedCount} + 1`,
              updatedAt: sql`(CURRENT_TIMESTAMP)`,
            })
            .where(eq(cdlCoupons.id, couponId));
        }

        // Update selection counts for analytics
        if (selectedThemeId) {
          await db
            .update(cdlThemes)
            .set({ selectionCount: sql`${cdlThemes.selectionCount} + 1` })
            .where(eq(cdlThemes.id, selectedThemeId));
        }

        for (const cakeItem of cakesData) {
          await db
            .update(cdlCakes)
            .set({ selectionCount: sql`${cdlCakes.selectionCount} + 1` })
            .where(eq(cdlCakes.id, cakeItem.id));
        }

        for (const decoItem of decorationsData) {
          await db
            .update(cdlDecorations)
            .set({ selectionCount: sql`${cdlDecorations.selectionCount} + 1` })
            .where(eq(cdlDecorations.id, decoItem.id));
        }

        res.json({
          success: true,
          submissionId: newSubmission?.id,
          amountToPay: finalAmountToPay,
          breakdown: {
            subtotal: subtotalAmount,
            pointsUsed: totalPointsUsed,
            couponDiscount,
            finalAmount: finalAmountToPay,
          },
          message:
            finalAmountToPay === 0
              ? "Submission completed successfully!"
              : "Submission created. Please proceed with payment.",
        });
      } catch (error) {
        console.error("Error submitting CDL:", error);
        res.status(500).json({ error: "Failed to submit CDL selections" });
      }
    },
  );

  // ========================================
  // 3. POST /api/cdl/public/:token/validate-coupon
  // Validate coupon code
  // ========================================
  app.post(
    "/api/cdl/public/:token/validate-coupon",
    async (req: Request, res: Response) => {
      try {
        const { token } = req.params;
        const { couponCode, orderAmount } = req.body;

        if (!couponCode) {
          return res.status(400).json({ error: "Coupon code is required" });
        }

        // Validate CDL link
        const cdlLink = await db.query.cdlLinks.findFirst({
          where: eq(cdlLinks.token, token),
        });

        if (!cdlLink || cdlLink.status !== "active") {
          return res.status(400).json({ error: "Invalid CDL link" });
        }

        // Find coupon
        const coupon = await db.query.cdlCoupons.findFirst({
          where: and(
            eq(cdlCoupons.code, couponCode.toUpperCase()),
            eq(cdlCoupons.isActive, true),
          ),
        });

        if (!coupon) {
          return res.status(404).json({
            valid: false,
            error: "Invalid coupon code",
          });
        }

        // Check validity dates
        const now = new Date().toISOString();
        if (now < coupon.validFrom) {
          return res.json({
            valid: false,
            error: "Coupon is not yet valid",
          });
        }

        if (now > coupon.validUntil) {
          return res.json({
            valid: false,
            error: "Coupon has expired",
          });
        }

        // Check usage limit
        if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
          return res.json({
            valid: false,
            error: "Coupon usage limit reached",
          });
        }

        // Check minimum order amount
        if (coupon.minOrderAmount && orderAmount < coupon.minOrderAmount) {
          return res.json({
            valid: false,
            error: `Minimum order amount of ₹${coupon.minOrderAmount} required`,
          });
        }

        // Calculate discount
        let discountAmount = 0;
        if (coupon.discountType === "percentage") {
          discountAmount = (orderAmount * coupon.discountValue) / 100;
          if (coupon.maxDiscount) {
            discountAmount = Math.min(discountAmount, coupon.maxDiscount);
          }
        } else {
          discountAmount = coupon.discountValue;
        }

        res.json({
          valid: true,
          coupon: {
            code: coupon.code,
            discountType: coupon.discountType,
            discountValue: coupon.discountValue,
            discountAmount,
            maxDiscount: coupon.maxDiscount,
            minOrderAmount: coupon.minOrderAmount,
          },
          message: `Coupon applied! You save ₹${discountAmount.toFixed(2)}`,
        });
      } catch (error) {
        console.error("Error validating coupon:", error);
        res.status(500).json({ error: "Failed to validate coupon" });
      }
    },
  );

  // ========================================
  // 4. GET /api/cdl/public/testimonials
  // Get approved testimonials for display
  // ========================================
  app.get(
    "/api/cdl/public/testimonials",
    async (req: Request, res: Response) => {
      try {
        const { featured } = req.query;

        let whereConditions: any = eq(cdlTestimonials.isApproved, true);

        if (featured === "true") {
          whereConditions = and(
            eq(cdlTestimonials.isApproved, true),
            eq(cdlTestimonials.isFeatured, true),
          );
        }

        const testimonials = await db.query.cdlTestimonials.findMany({
          where: whereConditions,
          orderBy: [desc(cdlTestimonials.createdAt)],
          limit: 50,
        });

        res.json({
          success: true,
          testimonials,
        });
      } catch (error) {
        console.error("Error fetching testimonials:", error);
        res.status(500).json({ error: "Failed to fetch testimonials" });
      }
    },
  );

  // ========================================
  // 5. POST /api/cdl/public/testimonials
  // Submit customer testimonial/review
  // ========================================
  app.post(
    "/api/cdl/public/testimonials",
    async (req: Request, res: Response) => {
      try {
        const {
          bookingId,
          submissionId,
          customerName,
          customerPhone,
          rating,
          themeRating,
          cakeRating,
          decorationRating,
          reviewText,
          images,
        } = req.body;

        if (!bookingId) {
          return res.status(400).json({ error: "Booking ID is required" });
        }

        // Verify booking exists
        const booking = await db.query.bookings.findFirst({
          where: eq(bookings.id, bookingId),
        });

        if (!booking) {
          return res.status(404).json({ error: "Booking not found" });
        }

        // Create testimonial (needs approval)
        const testimonialId = crypto.randomUUID();
        await db
          .insert(cdlTestimonials)
          .values({
            id: testimonialId,
            bookingId,
            submissionId: submissionId || null,
            customerName,
            customerPhone: customerPhone || null,
            rating,
            themeRating: themeRating || null,
            cakeRating: cakeRating || null,
            decorationRating: decorationRating || null,
            reviewText: reviewText || null,
            images: images ? JSON.stringify(images) : null,
            isApproved: false, // Requires staff approval
            isFeatured: false,
          });

        const newTestimonial = await db.query.cdlTestimonials.findFirst({
          where: eq(cdlTestimonials.id, testimonialId)
        });

        res.json({
          success: true,
          testimonial: newTestimonial,
          message:
            "Thank you for your review! It will be published after approval.",
        });
      } catch (error) {
        console.error("Error submitting testimonial:", error);
        res.status(500).json({ error: "Failed to submit testimonial" });
      }
    },
  );

  // ========================================
  // 6. GET /api/cdl/public/gallery
  // Get gallery items for inspiration
  // ========================================
  app.get("/api/cdl/public/gallery", async (req: Request, res: Response) => {
    try {
      const { featured, themeId, limit = 20 } = req.query;

      let whereConditions: any = undefined;

      if (featured === "true") {
        whereConditions = eq(cdlGallery.isFeatured, true);
      }

      if (themeId) {
        whereConditions = whereConditions
          ? and(whereConditions, eq(cdlGallery.themeId, themeId as string))
          : eq(cdlGallery.themeId, themeId as string);
      }

      const galleryItems = await db.query.cdlGallery.findMany({
        where: whereConditions,
        orderBy: [desc(cdlGallery.isFeatured), desc(cdlGallery.viewCount)],
        limit: parseInt(limit as string) || 20,
      });

      // Increment view count for each item
      for (const item of galleryItems) {
        await db
          .update(cdlGallery)
          .set({ viewCount: sql`${cdlGallery.viewCount} + 1` })
          .where(eq(cdlGallery.id, item.id));
      }

      res.json({
        success: true,
        gallery: galleryItems,
      });
    } catch (error) {
      console.error("Error fetching gallery:", error);
      res.status(500).json({ error: "Failed to fetch gallery" });
    }
  });

  console.log("CDL public routes registered successfully");
}
