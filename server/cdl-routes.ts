/**
 * CDL (Custom Dynamic Link) Feature - API Routes
 *
 * This file contains all backend API endpoints for the CDL feature
 */

import type { Express, Request, Response } from "express";
import { db } from "./db";
import { publishBookingCredits } from "./cdl-events";
import { isAuthenticated } from "./devAuth";
import crypto from "crypto";
import { eq, and, desc, sql, like } from "drizzle-orm";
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
  insertCdlLinkSchema,
  insertCdlThemeSchema,
  insertCdlCakeSchema,
  insertCdlDecorationSchema,
  insertCdlSubmissionSchema,
  insertCdlCouponSchema,
} from "../shared/schema";

// Helper: Generate random token
function generateToken(): string {
  return crypto.randomBytes(16).toString("hex"); // 32 characters
}

function generateUUID(): string {
  return crypto.randomUUID(); // Generate UUID for PostgreSQL compatibility
}

// Helper: Normalize phone number
function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function registerCDLRoutes(app: Express) {
  // ========================================
  // CDL LINKS MANAGEMENT (Staff Only)
  // ========================================

  /**
   * POST /api/cdl/links/create
   * Create a new CDL link for a booking with points allocation
   */
  app.post(
    "/api/cdl/links/create",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { bookingId, cakePoints, themePoints, decorationPoints } =
          req.body;
        const userId = req.user?.claims?.sub;

        console.log("[CDL Link Creation] Request received:", {
          bookingId,
          cakePoints,
          themePoints,
          decorationPoints,
          userId,
        });

        if (!bookingId) {
          return res.status(400).json({ error: "Booking ID is required" });
        }

        // Check if booking exists and get booking date
        const booking = await db.query.bookings.findFirst({
          where: eq(bookings.id, bookingId),
        });

        if (!booking) {
          console.error("[CDL Link Creation] Booking not found:", bookingId);
          return res.status(404).json({ error: "Booking not found" });
        }

        console.log("[CDL Link Creation] Booking found:", {
          id: booking.id,
          bookingDate: booking.bookingDate,
        });

        // Check if CDL link already exists for this booking
        const existing = await db.query.cdlLinks.findFirst({
          where: eq(cdlLinks.bookingId, bookingId),
        });

        if (existing) {
          console.log("[CDL Link Creation] Link already exists:", existing.id);
          return res.status(400).json({
            error: "CDL link already exists for this booking",
            link: existing,
          });
        }

        // Generate unique token and ID
        const token = generateToken();
        const id = generateUUID();
        const totalPoints =
          (cakePoints || 0) + (themePoints || 0) + (decorationPoints || 0);

        console.log("[CDL Link Creation] Attempting to insert:", {
          id,
          token: token.substring(0, 8) + "...",
          bookingId,
          bookingDate: booking.bookingDate,
          totalPoints,
        });

        // Insert CDL link with bookingDate (column now exists in database)
        const linkData = {
          id,
          token,
          bookingId,
          bookingDate: booking.bookingDate || null,
          cakePoints: cakePoints || 0,
          themePoints: themePoints || 0,
          decorationPoints: decorationPoints || 0,
          totalPoints,
          status: "active",
          createdBy: userId,
        };

        await db.insert(cdlLinks).values(linkData);
        const newLink = await db.query.cdlLinks.findFirst({ where: eq(cdlLinks.id, linkData.id) });
        console.log(
          "[CDL Link Creation] Link created successfully:",
          newLink?.id,
        );

        // Update booking with CDL link ID
        await db
          .update(bookings)
          .set({ cdlLinkId: newLink?.id })
          .where(eq(bookings.id, bookingId));

        // Build full CDL URL using request protocol to ensure it matches the current connection
        // This fixes SSL/protocol mismatch issues when PUBLIC_BASE_URL doesn't match the actual protocol
        const getBaseUrl = () => {
          // Detect the actual protocol being used (respects X-Forwarded-Proto header)
          // Trust proxy is enabled in routes.ts, so req.protocol will be correct
          const protocol = req.protocol || (req.secure ? 'https' : 'http');
          const requestHost = req.get('host') || req.get('x-forwarded-host') || 'localhost:5000';

          console.log('[CDL Link Creation] Request protocol:', protocol);
          console.log('[CDL Link Creation] Request host:', requestHost);
          console.log('[CDL Link Creation] PUBLIC_BASE_URL:', process.env.PUBLIC_BASE_URL || 'not set');

          // If on localhost, always use localhost to avoid SSL issues
          const isLocalhost = requestHost.includes('localhost') || requestHost.includes('127.0.0.1');

          if (isLocalhost) {
            // Always use HTTP for localhost to prevent SSL errors
            const baseUrl = `http://${requestHost}`;
            console.log('[CDL Link Creation] Using localhost URL (HTTP):', baseUrl);
            return baseUrl;
          }

          // For non-localhost, use PUBLIC_BASE_URL if set, otherwise use request host
          // But always use the request protocol to match the current connection
          if (process.env.PUBLIC_BASE_URL) {
            try {
              const publicUrl = new URL(process.env.PUBLIC_BASE_URL);
              // Use PUBLIC_BASE_URL's host but request's protocol to ensure compatibility
              const baseUrl = `${protocol}://${publicUrl.host}`;
              console.log('[CDL Link Creation] Using PUBLIC_BASE_URL with request protocol:', baseUrl);
              return baseUrl;
            } catch (error) {
              console.warn('[CDL Link Creation] Invalid PUBLIC_BASE_URL, using request host:', error);
            }
          }

          // Fallback to request host and protocol
          const baseUrl = `${protocol}://${requestHost}`;
          console.log('[CDL Link Creation] Using request-based URL:', baseUrl);
          return baseUrl;
        };

        const baseUrl = getBaseUrl();
        const cdlUrl = `${baseUrl}/cdl/${token}`;
        console.log('[CDL Link Creation] Generated CDL URL:', cdlUrl);

        res.json({
          success: true,
          link: newLink[0],
          url: cdlUrl,
          message: "CDL link created successfully",
        });
      } catch (error) {
        console.error("[CDL Link Creation] Error:", error);
        console.error(
          "[CDL Link Creation] Error stack:",
          error instanceof Error ? error.stack : "No stack trace",
        );
        res.status(500).json({
          error: "Failed to create CDL link",
          details: error instanceof Error ? error.message : "Unknown error",
        });
      }
    },
  );

  /**
   * GET /api/cdl/links/booking/:bookingId
   * Get CDL link for a specific booking
   */
  app.get(
    "/api/cdl/links/booking/:bookingId",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { bookingId } = req.params;

        const link = await db.query.cdlLinks.findFirst({
          where: eq(cdlLinks.bookingId, bookingId),
        });

        if (!link) {
          return res.status(404).json({ error: "CDL link not found" });
        }

        // Build CDL URL using request protocol to ensure it matches the current connection
        // This fixes SSL/protocol mismatch issues when PUBLIC_BASE_URL doesn't match the actual protocol
        const getBaseUrl = () => {
          // Detect the actual protocol being used (respects X-Forwarded-Proto header)
          // Trust proxy is enabled in routes.ts, so req.protocol will be correct
          const protocol = req.protocol || (req.secure ? 'https' : 'http');
          const requestHost = req.get('host') || req.get('x-forwarded-host') || 'localhost:5000';

          console.log('[CDL Link] Request protocol:', protocol);
          console.log('[CDL Link] Request host:', requestHost);
          console.log('[CDL Link] PUBLIC_BASE_URL:', process.env.PUBLIC_BASE_URL || 'not set');

          // If on localhost, always use localhost to avoid SSL issues
          const isLocalhost = requestHost.includes('localhost') || requestHost.includes('127.0.0.1');

          if (isLocalhost) {
            // Always use HTTP for localhost to prevent SSL errors
            const baseUrl = `http://${requestHost}`;
            console.log('[CDL Link] Using localhost URL (HTTP):', baseUrl);
            return baseUrl;
          }

          // For non-localhost, use PUBLIC_BASE_URL if set, otherwise use request host
          // But always use the request protocol to match the current connection
          if (process.env.PUBLIC_BASE_URL) {
            try {
              const publicUrl = new URL(process.env.PUBLIC_BASE_URL);
              // Use PUBLIC_BASE_URL's host but request's protocol to ensure compatibility
              const baseUrl = `${protocol}://${publicUrl.host}`;
              console.log('[CDL Link] Using PUBLIC_BASE_URL with request protocol:', baseUrl);
              return baseUrl;
            } catch (error) {
              console.warn('[CDL Link] Invalid PUBLIC_BASE_URL, using request host:', error);
            }
          }

          // Fallback to request host and protocol
          const baseUrl = `${protocol}://${requestHost}`;
          console.log('[CDL Link] Using request-based URL:', baseUrl);
          return baseUrl;
        };

        const baseUrl = getBaseUrl();
        const cdlUrl = `${baseUrl}/cdl/${link.token}`;
        console.log('[CDL Link] Generated CDL URL:', cdlUrl);

        res.json({
          link,
          url: cdlUrl,
        });
      } catch (error) {
        console.error("Error fetching CDL link:", error);
        res.status(500).json({ error: "Failed to fetch CDL link" });
      }
    },
  );

  /**
   * DELETE /api/cdl/links/:linkId
   * Cancel/delete a CDL link
   */
  app.delete(
    "/api/cdl/links/:linkId",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { linkId } = req.params;

        // Update status to cancelled instead of deleting
        await db
          .update(cdlLinks)
          .set({ status: "cancelled" })
          .where(eq(cdlLinks.id, linkId));

        res.json({ success: true, message: "CDL link cancelled" });
      } catch (error) {
        console.error("Error cancelling CDL link:", error);
        res.status(500).json({ error: "Failed to cancel CDL link" });
      }
    },
  );

  // ========================================
  // THEMES MANAGEMENT (Staff Only)
  // ========================================

  /**
   * GET /api/cdl/themes
   * List all themes (with optional filters)
   */
  app.get(
    "/api/cdl/themes",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { active, search } = req.query;

        let query = db.query.cdlThemes.findMany({
          orderBy: [desc(cdlThemes.createdAt)],
        });

        // Apply filters if needed (would need to update query)
        const themes = await query;

        // Ensure isActive is always a boolean
        const normalizedThemes = themes.map((theme: any) => ({
          ...theme,
          isActive: Boolean(theme.isActive),
        }));

        res.json(normalizedThemes);
      } catch (error) {
        console.error("Error fetching themes:", error);
        res.status(500).json({ error: "Failed to fetch themes" });
      }
    },
  );

  /**
   * POST /api/cdl/themes
   * Create a new theme
   */
  app.post(
    "/api/cdl/themes",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const userId = req.user?.claims?.sub;
        console.log("[CDL Themes POST] Request body:", JSON.stringify(req.body, null, 2));

        const data = insertCdlThemeSchema.parse(req.body);
        console.log("[CDL Themes POST] Parsed data:", JSON.stringify(data, null, 2));

        // Ensure isActive is properly converted to boolean
        const themeData = {
          id: generateUUID(),
          ...data,
          isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
          createdBy: userId,
        };

        console.log("[CDL Themes POST] Theme data to insert:", JSON.stringify(themeData, null, 2));

        await db.insert(cdlThemes).values(themeData);

        const newTheme = await db.query.cdlThemes.findFirst({
          where: eq(cdlThemes.id, themeData.id)
        });

        // Ensure isActive is always a boolean in the response
        const normalizedTheme = {
          ...newTheme,
          isActive: Boolean(newTheme?.isActive),
        };

        console.log("[CDL Themes POST] Success, returning theme:", newTheme?.id);
        res.json(normalizedTheme);
      } catch (error: any) {
        console.error("[CDL Themes POST] Error creating theme:", error);
        console.error("[CDL Themes POST] Error details:", {
          message: error.message,
          name: error.name,
          issues: error.issues,
          stack: error.stack
        });
        res
          .status(400)
          .json({
            error: error.message || "Failed to create theme",
            details: error.issues || error.toString()
          });
      }
    },
  );

  /**
   * PATCH /api/cdl/themes/:id
   * Update a theme
   */
  app.patch(
    "/api/cdl/themes/:id",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { id } = req.params;
        const updates = req.body;

        // Ensure isActive is properly converted to boolean if provided
        const updateData: any = { ...updates };
        if (updates.isActive !== undefined) {
          updateData.isActive = Boolean(updates.isActive);
        }

        const updated = await db
          .update(cdlThemes)
          .set({ ...updateData, updatedAt: sql`(CURRENT_TIMESTAMP)` })
          .where(eq(cdlThemes.id, id));

        const updatedTheme = await db.query.cdlThemes.findFirst({
          where: eq(cdlThemes.id, id)
        });

        // Ensure isActive is always a boolean in the response
        const normalizedTheme = {
          ...updatedTheme,
          isActive: Boolean(updatedTheme?.isActive),
        };
        res.json(normalizedTheme);
      } catch (error) {
        console.error("Error updating theme:", error);
        res.status(500).json({ error: "Failed to update theme" });
      }
    },
  );

  /**
   * DELETE /api/cdl/themes/:id
   * Deactivate a theme
   */
  app.delete(
    "/api/cdl/themes/:id",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { id } = req.params;

        await db
          .update(cdlThemes)
          .set({ isActive: false })
          .where(eq(cdlThemes.id, id));

        res.json({ success: true, message: "Theme deactivated" });
      } catch (error) {
        console.error("Error deactivating theme:", error);
        res.status(500).json({ error: "Failed to deactivate theme" });
      }
    },
  );

  // ========================================
  // CAKES MANAGEMENT (Staff Only) - Similar to Themes
  // ========================================

  app.get(
    "/api/cdl/cakes",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const cakes = await db.query.cdlCakes.findMany({
          orderBy: [desc(cdlCakes.createdAt)],
        });
        // Ensure isActive is always a boolean
        const normalizedCakes = cakes.map((cake: any) => ({
          ...cake,
          isActive: Boolean(cake.isActive),
        }));
        res.json(normalizedCakes);
      } catch (error) {
        console.error("Error fetching cakes:", error);
        res.status(500).json({ error: "Failed to fetch cakes" });
      }
    },
  );

  app.post(
    "/api/cdl/cakes",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const userId = req.user?.claims?.sub;
        const data = insertCdlCakeSchema.parse(req.body);

        // Handle both imageUrl and legacy images field
        // Ensure isActive is properly converted to boolean
        const cakeData = {
          id: generateUUID(),
          ...data,
          isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
          createdBy: userId,
        };

        await db.insert(cdlCakes).values(cakeData);
        const newCake = await db.query.cdlCakes.findFirst({
          where: eq(cdlCakes.id, cakeData.id)
        });

        // Ensure isActive is always a boolean in the response
        const normalizedCake = {
          ...newCake,
          isActive: Boolean(newCake?.isActive),
        };
        res.json(normalizedCake);
      } catch (error: any) {
        console.error("Error creating cake:", error);
        res
          .status(400)
          .json({ error: error.message || "Failed to create cake" });
      }
    },
  );

  app.patch(
    "/api/cdl/cakes/:id",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { id } = req.params;
        const updates = req.body;

        // Ensure isActive is properly converted to boolean if provided
        const updateData: any = { ...updates };
        if (updates.isActive !== undefined) {
          updateData.isActive = Boolean(updates.isActive);
        }

        const updated = await db
          .update(cdlCakes)
          .set({ ...updateData, updatedAt: sql`(CURRENT_TIMESTAMP)` })
          .where(eq(cdlCakes.id, id));

        const updatedCake = await db.query.cdlCakes.findFirst({
          where: eq(cdlCakes.id, id)
        });

        // Ensure isActive is always a boolean in the response
        const normalizedCake = {
          ...updatedCake,
          isActive: Boolean(updatedCake?.isActive),
        };
        res.json(normalizedCake);
      } catch (error) {
        console.error("Error updating cake:", error);
        res.status(500).json({ error: "Failed to update cake" });
      }
    },
  );

  app.delete(
    "/api/cdl/cakes/:id",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { id } = req.params;

        await db
          .update(cdlCakes)
          .set({ isActive: false })
          .where(eq(cdlCakes.id, id));

        res.json({ success: true, message: "Cake deactivated" });
      } catch (error) {
        console.error("Error deactivating cake:", error);
        res.status(500).json({ error: "Failed to deactivate cake" });
      }
    },
  );

  // ========================================
  // DECORATIONS MANAGEMENT (Staff Only)
  // ========================================

  app.get(
    "/api/cdl/decorations",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const decorations = await db.query.cdlDecorations.findMany({
          orderBy: [desc(cdlDecorations.createdAt)],
        });
        // Ensure isActive is always a boolean
        const normalizedDecorations = decorations.map((decoration: any) => ({
          ...decoration,
          isActive: Boolean(decoration.isActive),
        }));
        res.json(normalizedDecorations);
      } catch (error) {
        console.error("Error fetching decorations:", error);
        res.status(500).json({ error: "Failed to fetch decorations" });
      }
    },
  );

  app.post(
    "/api/cdl/decorations",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const userId = req.user?.claims?.sub;
        const data = insertCdlDecorationSchema.parse(req.body);

        // Handle both imageUrl and legacy images field
        // Ensure isActive is properly converted to boolean
        const decorationData = {
          id: generateUUID(),
          ...data,
          isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
          createdBy: userId,
        };

        await db
          .insert(cdlDecorations)
          .values(decorationData);

        const newDecoration = await db.query.cdlDecorations.findFirst({
          where: eq(cdlDecorations.id, decorationData.id)
        });

        // Ensure isActive is always a boolean in the response
        const normalizedDecoration = {
          ...newDecoration,
          isActive: Boolean(newDecoration?.isActive),
        };
        res.json(normalizedDecoration);
      } catch (error: any) {
        console.error("Error creating decoration:", error);
        res
          .status(400)
          .json({ error: error.message || "Failed to create decoration" });
      }
    },
  );

  app.patch(
    "/api/cdl/decorations/:id",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { id } = req.params;
        const updates = req.body;

        // Ensure isActive is properly converted to boolean if provided
        const updateData: any = { ...updates };
        if (updates.isActive !== undefined) {
          updateData.isActive = Boolean(updates.isActive);
        }

        const updated = await db
          .update(cdlDecorations)
          .set({ ...updateData, updatedAt: sql`(CURRENT_TIMESTAMP)` })
          .where(eq(cdlDecorations.id, id));

        const updatedDecoration = await db.query.cdlDecorations.findFirst({
          where: eq(cdlDecorations.id, id)
        });

        // Ensure isActive is always a boolean in the response
        const normalizedDecoration = {
          ...updatedDecoration,
          isActive: Boolean(updatedDecoration?.isActive),
        };
        res.json(normalizedDecoration);
      } catch (error) {
        console.error("Error updating decoration:", error);
        res.status(500).json({ error: "Failed to update decoration" });
      }
    },
  );

  app.delete(
    "/api/cdl/decorations/:id",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { id } = req.params;

        await db
          .update(cdlDecorations)
          .set({ isActive: false })
          .where(eq(cdlDecorations.id, id));

        res.json({ success: true, message: "Decoration deactivated" });
      } catch (error) {
        console.error("Error deactivating decoration:", error);
        res.status(500).json({ error: "Failed to deactivate decoration" });
      }
    },
  );

  // ========================================
  // SUBMISSIONS MANAGEMENT (Staff Only)
  // ========================================

  /**
   * GET /api/cdl/submissions
   * Get all CDL submissions with filters
   */
  app.get(
    "/api/cdl/submissions",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { status, bookingId, startDate, endDate, search } = req.query;

        // Use explicit joins instead of "with" relations to avoid complex subqueries
        // that might fail on some MySQL/MariaDB versions
        const rows = await db
          .select({
            submission: cdlSubmissions,
            booking: bookings,
            selectedTheme: cdlThemes,
          })
          .from(cdlSubmissions)
          .leftJoin(bookings, eq(cdlSubmissions.bookingId, bookings.id))
          .leftJoin(cdlThemes, eq(cdlSubmissions.selectedThemeId, cdlThemes.id))
          .orderBy(desc(cdlSubmissions.createdAt));

        // Normalize payload for the admin UI (Customer Orders/Decorations pages)
        const submissions = rows.map((row: any) => {
          const r = row.submission;
          const booking = row.booking;
          const selectedTheme = row.selectedTheme;

          let cakes: any[] = [];
          let decorations: any[] = [];
          try {
            cakes = r.selectedCakes ? JSON.parse(r.selectedCakes) : [];
          } catch { }
          try {
            decorations = r.selectedDecorations ? JSON.parse(r.selectedDecorations) : [];
          } catch { }

          // Build a unified order items array for UI consumption
          const items = [
            ...cakes.map((c) => ({ type: "cake", ...c })),
            ...decorations.map((d) => ({ type: "decoration", ...d })),
          ];

          return {
            ...r,
            booking,
            selectedTheme,
            // Friendly aliases used by UI
            creditsApplied: Number(r.totalPointsUsed || 0),
            cakeCreditsApplied: Number(r.cakePointsUsed || 0),
            decorationCreditsApplied: Number(r.decorationPointsUsed || 0),
            themeCreditsApplied: Number(r.themePointsUsed || 0),
            orderDetails: {
              items,
              cakes,
              decorations,
            },
          };
        });

        res.json(submissions);
      } catch (error) {
        console.error("Error fetching submissions:", error);
        res.status(500).json({ error: "Failed to fetch submissions" });
      }
    },
  );

  /**
   * PATCH /api/cdl/links/:id/points
   * Update credits/points on a CDL link by ID
   */
  app.patch(
    "/api/cdl/links/:id/points",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { id } = req.params;
        const { cakePoints, themePoints, decorationPoints } = req.body || {};

        // Validate numbers and recompute total
        const nextCake = Number(cakePoints ?? 0);
        const nextTheme = Number(themePoints ?? 0);
        const nextDeco = Number(decorationPoints ?? 0);
        const nextTotal = nextCake + nextTheme + nextDeco;

        const updated = await db
          .update(cdlLinks)
          .set({
            cakePoints: nextCake,
            themePoints: nextTheme,
            decorationPoints: nextDeco,
            totalPoints: nextTotal,
            updatedAt: sql`(CURRENT_TIMESTAMP)`,
          })
          .where(eq(cdlLinks.id, id));

        const updatedLink = await db.query.cdlLinks.findFirst({
          where: eq(cdlLinks.id, id)
        });

        if (!updatedLink) return res.status(404).json({ error: "CDL link not found" });

        // Publish SSE update by bookingId
        if (updatedLink) publishBookingCredits(updatedLink.bookingId, {
          availableCredits: { total: nextTotal, cake: nextCake, theme: nextTheme, decoration: nextDeco },
        });

        res.json({ success: true, link: updatedLink });
      } catch (error) {
        console.error("Error updating CDL points:", error);
        res.status(500).json({ error: "Failed to update CDL points" });
      }
    },
  );

  /**
   * PATCH /api/cdl/links/booking/:bookingId/points
   * Update credits/points on a CDL link by Booking ID
   */
  app.patch(
    "/api/cdl/links/booking/:bookingId/points",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { bookingId } = req.params as any;
        const { cakePoints, themePoints, decorationPoints } = req.body || {};

        const link = await db.query.cdlLinks.findFirst({ where: eq(cdlLinks.bookingId, bookingId) });
        if (!link) return res.status(404).json({ error: "CDL link not found for booking" });

        const nextCake = Number(cakePoints ?? link.cakePoints ?? 0);
        const nextTheme = Number(themePoints ?? link.themePoints ?? 0);
        const nextDeco = Number(decorationPoints ?? link.decorationPoints ?? 0);
        const nextTotal = nextCake + nextTheme + nextDeco;

        await db
          .update(cdlLinks)
          .set({
            cakePoints: nextCake,
            themePoints: nextTheme,
            decorationPoints: nextDeco,
            totalPoints: nextTotal,
            updatedAt: sql`(CURRENT_TIMESTAMP)`,
          })
          .where(eq(cdlLinks.id, link.id));

        const updatedLink = await db.query.cdlLinks.findFirst({
          where: eq(cdlLinks.bookingId, bookingId)
        });

        // Publish SSE update by bookingId
        publishBookingCredits(bookingId, {
          availableCredits: { total: nextTotal, cake: nextCake, theme: nextTheme, decoration: nextDeco },
        });

        res.json({ success: true, link: updatedLink });
      } catch (error) {
        console.error("Error updating CDL points by booking:", error);
        res.status(500).json({ error: "Failed to update CDL points" });
      }
    },
  );

  /**
   * GET /api/cdl/submissions/:id
   * Get single submission details
   */
  app.get(
    "/api/cdl/submissions/:id",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { id } = req.params;

        const submissionRows = await db
          .select()
          .from(cdlSubmissions)
          .where(eq(cdlSubmissions.id, id))
          .limit(1);

        if (!submissionRows || submissionRows.length === 0) {
          return res.status(404).json({ error: "Submission not found" });
        }

        const r: any = submissionRows[0];
        let cakes: any[] = [];
        let decorations: any[] = [];
        try { cakes = r.selectedCakes ? JSON.parse(r.selectedCakes) : []; } catch { }
        try { decorations = r.selectedDecorations ? JSON.parse(r.selectedDecorations) : []; } catch { }

        const items = [
          ...cakes.map((c) => ({ type: "cake", ...c })),
          ...decorations.map((d) => ({ type: "decoration", ...d })),
        ];

        res.json({
          ...r,
          creditsApplied: Number(r.totalPointsUsed || 0),
          cakeCreditsApplied: Number(r.cakePointsUsed || 0),
          decorationCreditsApplied: Number(r.decorationPointsUsed || 0),
          themeCreditsApplied: Number(r.themePointsUsed || 0),
          orderDetails: { items, cakes, decorations },
        });
      } catch (error) {
        console.error("Error fetching submission:", error);
        res.status(500).json({ error: "Failed to fetch submission" });
      }
    },
  );

  /**
   * PATCH /api/cdl/submissions/:id/payment
   * Mark submission payment as completed
   */
  app.patch(
    "/api/cdl/submissions/:id/payment",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { id } = req.params;
        const { paymentStatus, paymentMethod, paymentId } = req.body;

        const updated = await db
          .update(cdlSubmissions)
          .set({
            paymentStatus: paymentStatus || "completed",
            paymentMethod,
            paymentId,
            paymentCompletedAt: sql`(CURRENT_TIMESTAMP)`,
            updatedAt: sql`(CURRENT_TIMESTAMP)`,
          })
          .where(eq(cdlSubmissions.id, id));

        const updatedSubmission = await db.query.cdlSubmissions.findFirst({
          where: eq(cdlSubmissions.id, id)
        });

        res.json(updated[0]);
      } catch (error) {
        console.error("Error updating payment status:", error);
        res.status(500).json({ error: "Failed to update payment status" });
      }
    },
  );

  // Continue in next part...
  /**
   * GET /api/cdl/orders
   * Admin view of CDL orders (submissions) with normalized fields
   * Optional query: bookingId
   */
  app.get(
    "/api/cdl/orders",
    isAuthenticated,
    async (req: any, res: Response) => {
      try {
        const { bookingId } = req.query as any;
        const whereClause = bookingId ? eq(cdlSubmissions.bookingId, String(bookingId)) : undefined;
        const rows = await db.query.cdlSubmissions.findMany({
          where: whereClause as any,
          orderBy: [desc(cdlSubmissions.createdAt)],
        });
        const normalized = rows.map((r: any) => {
          let cakes: any[] = [];
          let decorations: any[] = [];
          try { cakes = r.selectedCakes ? JSON.parse(r.selectedCakes) : []; } catch { }
          try { decorations = r.selectedDecorations ? JSON.parse(r.selectedDecorations) : []; } catch { }
          const items = [
            ...cakes.map((c) => ({ type: "cake", ...c })),
            ...decorations.map((d) => ({ type: "decoration", ...d })),
          ];
          return {
            ...r,
            creditsApplied: Number(r.totalPointsUsed || 0),
            orderDetails: { items, cakes, decorations },
          };
        });
        res.json(normalized);
      } catch (error) {
        console.error("Error fetching CDL orders:", error);
        res.status(500).json({ error: "Failed to fetch CDL orders" });
      }
    },
  );

  console.log("CDL routes registered successfully");
}
