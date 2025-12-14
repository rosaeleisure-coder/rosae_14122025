/**
 * V1 API Routes - New endpoints for the updated CDL wizard
 *
 * This file contains the new API endpoints as specified:
 * - GET /api/v1/config/options - Dynamic pricing and options
 * - POST /api/v1/orders - Authenticated order submission
 */

import type { Express, Request, Response } from "express";
import crypto from "crypto";
import { db } from "./db";
import { isAuthenticated } from "./devAuth";
import { eq, and, desc, sql } from "drizzle-orm";
import { handleCalendarWebhook } from "./calendar-webhook";
import { watchManager } from "./calendar-watch-manager";
import {
  cdlLinks,
  cdlThemes,
  cdlCakes,
  cdlDecorations,
  cdlSubmissions,
  bookings,
  users,
} from "../shared/schema";

export function registerV1Routes(app: Express) {
  console.log("🔧 Registering V1 API routes...");

  // Test route to verify registration
  app.get("/api/v1/test", (req, res) => {
    console.log("[V1] Test route called");
    res.json({ success: true, message: "V1 API is working" });
  });

  // ========================================
  // 1. GET /api/v1/config/options
  // Get all dynamic pricing and options for the wizard
  // ========================================
  app.get("/api/v1/config/options", async (req: Request, res: Response) => {
    try {
      console.log("[V1] Config options requested");
      // Get active themes
      const themes = await db.query.cdlThemes.findMany({
        where: eq(cdlThemes.isActive, true),
        orderBy: [desc(cdlThemes.createdAt)],
      });

      // Get active cakes
      const cakes = await db.query.cdlCakes.findMany({
        where: eq(cdlCakes.isActive, true),
        orderBy: [desc(cdlCakes.createdAt)],
      });

      // Get active decorations
      const decorations = await db.query.cdlDecorations.findMany({
        where: eq(cdlDecorations.isActive, true),
        orderBy: [desc(cdlDecorations.createdAt)],
      });

      // Transform data to match frontend expectations
      const transformedThemes = themes.map((theme: any) => ({
        ...theme,
        displayName: theme.name,
        displayPrice: 0, // Themes are free
      }));

      const transformedDecorations = decorations.map((deco: any) => ({
        ...deco,
        displayName: deco.name,
        displayPrice: deco.price,
      }));

      // Categorize cakes
      const normalCakes = cakes.filter(
        (cake: any) => cake.category !== "premium",
      );
      const premiumCakes = cakes.filter(
        (cake: any) => cake.category === "premium",
      );

      res.json({
        success: true,
        data: {
          themes: transformedThemes,
          cakes: {
            normal: normalCakes,
            premium: premiumCakes,
          },
          decorations: transformedDecorations,
          points: {
            totalPoints: 500,
            themePoints: 0, // Themes are free
            cakePoints: 500,
            decorationPoints: 500,
          },
          // Add any other configuration options here
          features: {
            allowMultipleDecorations: true,
            allowCustomRequests: true,
            showCredits: true,
          },
        },
      });
    } catch (error) {
      console.error("Error fetching config options:", error);
      res.status(500).json({ error: "Failed to fetch configuration options" });
    }
  });

  // ========================================
  // 2. POST /api/v1/orders
  // Public order submission with server-side calculations
  // ========================================
  app.post("/api/v1/orders", async (req: any, res: Response) => {
    try {
      const {
        token,
        selectedTheme,
        selectedCake,
        selectedDecorations,
        specialPersonName,
        customerName,
        customerPhone,
        customRequests,
      } = req.body;

      // Validate token and get CDL link
      const cdlLink = await db.query.cdlLinks.findFirst({
        where: eq(cdlLinks.token, token),
      });

      if (!cdlLink) {
        return res.status(400).json({ error: "Invalid CDL link" });
      }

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

      // Server-side calculation logic
      let subtotal = 0;
      let themePrice = 0;
      let cakePrice = 0;
      let decorationsTotal = 0;

      // Themes are free
      if (selectedTheme?.id) {
        const theme = await db.query.cdlThemes.findFirst({
          where: eq(cdlThemes.id, selectedTheme.id),
        });
        if (theme && theme.isActive) {
          themePrice = 0; // Free
          subtotal += themePrice;
        }
      }

      // Calculate cake cost and enrich data
      let enrichedCakeData = null;
      if (selectedCake?.id) {
        const cake = await db.query.cdlCakes.findFirst({
          where: eq(cdlCakes.id, selectedCake.id),
        });
        if (cake && cake.isActive) {
          // Use the weight-based price from frontend selection
          cakePrice = selectedCake.price || cake.price;
          subtotal += cakePrice;

          // Store enriched data with name, price, and other details
          enrichedCakeData = {
            id: cake.id,
            name: cake.name,
            price: cakePrice,
            category: cake.category,
            imageUrl: cake.imageUrl,
            weight: selectedCake.weight || null,
          };
        }
      }

      // Calculate decorations cost and enrich data
      const enrichedDecorationsData = [];
      const decorationIds = selectedDecorations?.map((d: any) => d.id) || [];
      for (const decoId of decorationIds) {
        const decoration = await db.query.cdlDecorations.findFirst({
          where: eq(cdlDecorations.id, decoId),
        });
        if (decoration && decoration.isActive) {
          decorationsTotal += decoration.price;
          subtotal += decoration.price;

          // Store enriched data with name, price, and other details
          enrichedDecorationsData.push({
            id: decoration.id,
            name: decoration.name,
            price: decoration.price,
            quantity: 1,
            category: decoration.category,
          });
        }
      }

      // Apply credits/points
      const themePointsUsed = 0; // No points for free themes
      const cakePointsUsed = Math.min(cakePrice, cdlLink.cakePoints);
      const decorationPointsUsed = Math.min(
        decorationsTotal,
        cdlLink.decorationPoints,
      );
      const totalPointsUsed =
        themePointsUsed + cakePointsUsed + decorationPointsUsed;

      // Calculate final amount
      const finalAmountToPay = Math.max(0, subtotal - totalPointsUsed);

      // Create submission
      const newSubmission = await db
        .insert(cdlSubmissions)
        .values({
          id: crypto.randomUUID(),
          cdlLinkId: cdlLink.id,
          bookingId: booking.id,
          customerName,
          customerPhone,
          selectedThemeId: selectedTheme?.id || null,
          selectedThemePrice: themePrice,
          themePointsUsed,
          selectedCakes: enrichedCakeData
            ? JSON.stringify([enrichedCakeData])
            : null,
          cakesSubtotal: cakePrice,
          cakePointsUsed,
          selectedDecorations: JSON.stringify(enrichedDecorationsData),
          decorationsSubtotal: decorationsTotal,
          decorationPointsUsed,
          customRequests: customRequests || null,
          totalPointsUsed,
          subtotalAmount: subtotal,
          couponDiscount: 0, // No coupon support in this version
          finalAmountToPay,
          paymentStatus: finalAmountToPay === 0 ? "free" : "pending",
        })
        ;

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
          cdlSubmissionId: newSubmission[0].id,
          updatedAt: sql`(CURRENT_TIMESTAMP)`,
        })
        .where(eq(bookings.id, booking.id));

      // Update selection counts for analytics
      if (selectedTheme?.id) {
        await db
          .update(cdlThemes)
          .set({ selectionCount: sql`${cdlThemes.selectionCount} + 1` })
          .where(eq(cdlThemes.id, selectedTheme.id));
      }

      if (selectedCake?.id) {
        await db
          .update(cdlCakes)
          .set({ selectionCount: sql`${cdlCakes.selectionCount} + 1` })
          .where(eq(cdlCakes.id, selectedCake.id));
      }

      for (const decoId of decorationIds) {
        await db
          .update(cdlDecorations)
          .set({ selectionCount: sql`${cdlDecorations.selectionCount} + 1` })
          .where(eq(cdlDecorations.id, decoId));
      }

      // Get updated user credits (assuming user has a credits field)
      // For now, we'll just return the points used
      const remainingCredits = Math.max(
        0,
        cdlLink.totalPoints - totalPointsUsed,
      );

      res.json({
        success: true,
        data: {
          submissionId: newSubmission[0].id,
          orderSummary: {
            subtotal,
            pointsUsed: totalPointsUsed,
            finalAmount: finalAmountToPay,
            remainingCredits,
          },
          message:
            finalAmountToPay === 0
              ? "Thanks for your choice!"
              : `Thanks for your choice! Please pay ₹${finalAmountToPay} at the venue.`,
          reference: `ROSAE-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${newSubmission[0].id.slice(-3).toUpperCase()}`,
        },
      });
    } catch (error) {
      console.error("Error submitting order:", error);
      res.status(500).json({ error: "Failed to submit order" });
    }
  });

  // ========================================
  // Calendar Webhook for Real-time Sync
  // ========================================
  app.post("/api/calendar/webhook", handleCalendarWebhook);

  // ========================================
  // Calendar Watch Management (Admin)
  // ========================================
  app.get("/api/calendar/watch/status", (req, res) => {
    try {
      const status = watchManager.status();
      res.json({ success: true, data: status });
    } catch (error) {
      res.status(500).json({ error: "Failed to get watch status" });
    }
  });

  app.post("/api/calendar/watch/setup", async (req, res) => {
    try {
      const success = await watchManager.setup();
      res.json({
        success,
        message: success
          ? "Watch channel established"
          : "Failed to establish watch channel",
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to setup watch channel" });
    }
  });

  app.post("/api/calendar/watch/stop", async (req, res) => {
    try {
      const success = await watchManager.stop();
      res.json({
        success,
        message: success
          ? "Watch channel stopped"
          : "Failed to stop watch channel",
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to stop watch channel" });
    }
  });

  app.post("/api/calendar/watch/renew", async (req, res) => {
    try {
      const success = await watchManager.renew();
      res.json({
        success,
        message: success
          ? "Watch channel renewed"
          : "Failed to renew watch channel",
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to renew watch channel" });
    }
  });

  console.log("V1 API routes registered successfully");
}
