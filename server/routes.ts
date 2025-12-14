import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import fs from "fs";
import path from "path";
import archiver from "archiver";
import { isAuthenticated } from "./devAuth";
import { db } from "./db";
import { eq, and, or, like, desc, sql } from "drizzle-orm";
import {
  insertBookingSchema,
  insertExpenseSchema,
  insertLeaveApplicationSchema,
  insertCustomerTicketSchema,
  insertLeadInfoSchema,
  insertNoteSchema,
  insertInfrastructureIssueSchema,
  insertTaskSchema,
  insertInfrastructureIssueCommentSchema,
  infrastructureIssues,
  infrastructureIssueComments,
  tasks,
  type Booking,
  type Note,
} from "@shared/schema";
import { syncBookingCashTransaction } from "./cash-service";
import session from "express-session";
import bcrypt from "bcryptjs";
// Google Calendar integration removed for production deployment

// CDL Feature Routes
import { registerCDLRoutes } from "./cdl-routes";
import { registerCDLPublicRoutes } from "./cdl-public-routes";
import { registerCDLImageRoutes } from "./cdl-image-routes";
import { registerCDLCouponRoutes } from "./cdl-coupon-routes";
import { registerV1Routes } from "./v1-routes";
import { registerCashRoutes } from "./cash-routes";

// Calendar Real-time Sync
import { handleCalendarWebhook } from "./calendar-webhook-handler";
import { registerAdminCalendarRoutes } from "./admin-calendar-routes";

// Reminder System
import { reminderRoutes } from "./reminder-routes";

// Receiver: Google Calendar push or custom webhook to create bookings
// POST /api/webhooks/booking { title, startTime, endTime, theatreName?, guests?, customerName?, phoneNumber? }
// GET /api/webhooks/booking - handle Google OAuth callback
export function registerWebhookRoutes(app: Express) {
  // Google Calendar webhook endpoint for real-time sync
  app.post("/api/calendar/webhook", handleCalendarWebhook);

  // Test endpoint to verify webhook is accessible
  app.get("/api/calendar/webhook", (req, res) => {
    res.send("Calendar webhook endpoint is active");
  });

  // Google OAuth callback handler
  app.get("/api/webhooks/booking", async (req: any, res) => {
    try {
      const { code } = req.query;

      if (!code) {
        return res.status(400).json({ message: "Missing authorization code" });
      }

      console.log("Received Google OAuth callback with code");

      // Exchange code for tokens using the google module
      const { exchangeCodeForTokens } = await import("./google");
      const tokens = await exchangeCodeForTokens(code as string);

      // Redirect to success page or show success message
      res.json({
        ok: true,
        message: "Google Calendar authorization successful",
        redirectUrl:
          process.env.PUBLIC_BASE_URL + "/bookings?calendar_connected=true",
      });
    } catch (error) {
      console.error("Google OAuth callback error:", error);
      res.status(500).json({
        ok: false,
        message: "Failed to authorize with Google Calendar",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.post("/api/webhooks/booking", async (req: any, res) => {
    try {
      const body = req.body || {};
      const startIso = body.startTime;
      const endIso = body.endTime;
      if (!startIso || !endIso)
        return res
          .status(400)
          .json({ message: "startTime and endTime required" });

      const pad = (n: number) => String(n).padStart(2, "0");
      const start = new Date(startIso);
      const end = new Date(endIso);
      const bookingDate = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`;

      // Treat timeslot as string to avoid timezone conversion issues in production
      const startTimeStr = startIso.substring(11, 16); // HH:MM format from ISO string
      const endTimeStr = endIso.substring(11, 16); // HH:MM format from ISO string
      const timeSlot = `${startTimeStr}-${endTimeStr}`;

      // Optional mapping from title if provided
      let theatreName = body.theatreName || "Screen-1";
      let guests = typeof body.guests === "number" ? body.guests : 2;
      let customerName = body.customerName || "Walk-in";
      let phoneNumber = body.phoneNumber || undefined;

      if (body.title && !body.theatreName) {
        try {
          const parts = String(body.title)
            .split(" - ")
            .map((s: string) => s.trim());
          if (parts[0]) theatreName = parts[0];
          if (parts[1] && /\d+/.test(parts[1]))
            guests = parseInt(parts[1].match(/\d+/)![0], 10);
          if (parts[2] && !body.customerName) {
            customerName = parts[2]
              .replace(/\((.*?)\)/, (m: any, p1: string) => {
                phoneNumber = phoneNumber || p1;
                return "".trim();
              })
              .trim();
          }
        } catch { }
      }

      // Deduplicate if phone provided
      if (phoneNumber) {
        const exists = await storage.getBookingByPhoneDateAndSlot(
          phoneNumber,
          bookingDate,
          timeSlot,
        );
        if (exists)
          return res.json({ ok: true, deduped: true, bookingId: exists.id });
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
        createdBy: null,
      });
      res.json({ ok: true, booking });
    } catch (e) {
      console.error("booking webhook error", e);
      res.status(500).json({ ok: false });
    }
  });

  // Google Calendar real-time webhook endpoint
  app.post("/api/calendar/webhook", handleCalendarWebhook);
}

// Calendar integration disabled for production deployment

// Calendar webhook integration disabled for production deployment

export async function registerRoutes(app: Express): Promise<Server> {
  // Simple webhook notification function (no-op for now)
  const sendWebhookNotification = async (type: string, data: any) => {
    // Webhook notifications disabled for production deployment
    console.log(`Webhook notification: ${type}`, data);
  };

  // Set up session middleware with production-ready store
  // Trust proxy if running behind a reverse proxy (e.g., Render/NGINX)
  app.set("trust proxy", 1);

  const cookieSecure =
    process.env.COOKIE_SECURE === "true" ||
    (process.env.NODE_ENV === "production" &&
      String(process.env.PUBLIC_BASE_URL || "").startsWith("https://"));

  let sessionConfig: any = {
    secret: process.env.SESSION_SECRET || "rosae-dev-secret",
    resave: false,
    saveUninitialized: false,
    proxy: true, // hint express-session we're behind a proxy
    cookie: {
      httpOnly: true,
      secure: cookieSecure, // configurable secure flag
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  };

  // Use PostgreSQL session store in production
  if (process.env.DATABASE_URL && process.env.NODE_ENV === "production") {
    try {
      const ConnectPgSimple = require("connect-pg-simple")(session);
      const { Pool } = require("pg");
      const pool = new Pool({ connectionString: process.env.DATABASE_URL });
      sessionConfig.store = new ConnectPgSimple({ pool });
      console.log("Using PostgreSQL session store for production");
    } catch (error) {
      console.warn(
        "Failed to set up PostgreSQL session store, using default:",
        error.message,
      );
    }
  }

  app.use(session(sessionConfig));

  // Welcome endpoint with request logging
  app.get("/api/welcome", (req: any, res) => {
    // Log request metadata
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.path} - IP: ${req.ip || req.connection.remoteAddress}`,
    );

    // Return welcome message
    res.json({
      message: "Welcome to the Rosae API Service!",
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.path,
    });
  });

  // Reschedule routes
  app.get("/api/reschedules", isAuthenticated, async (req: any, res) => {
    try {
      const {
        startDate,
        endDate,
        phone,
        page = "1",
        pageSize = "10",
      } = req.query;

      const filters: any = {};
      if (startDate) filters.startDate = startDate;
      if (endDate) filters.endDate = endDate;
      if (phone) filters.phone = phone;

      const pageNum = parseInt(page as string, 10) || 1;
      const pageSizeNum = parseInt(pageSize as string, 10) || 10;

      console.log(
        "Fetching reschedules with filters:",
        filters,
        "page:",
        pageNum,
        "pageSize:",
        pageSizeNum,
      );

      // Get reschedules with filters and pagination
      const result = await storage.getReschedules(
        filters,
        pageNum,
        pageSizeNum,
      );

      console.log("Reschedules found:", result.reschedules.length);

      // Enrich with customer information
      const enrichedReschedules = await Promise.all(
        result.reschedules.map(async (r: any) => {
          try {
            const booking = await storage.getBookingById(
              r.bookingId || r.booking_id,
            );
            if (!booking) {
              console.log(
                "Booking not found for reschedule:",
                r.bookingId || r.booking_id,
              );
              return {
                ...r,
                customer_name: "Unknown",
                customer_phone: "-",
              };
            }
            return {
              ...r,
              customer_name: booking?.customerName || booking?.customer_name,
              customer_phone: booking?.phoneNumber || booking?.phone_number,
            };
          } catch (error) {
            console.error("Error fetching booking for reschedule:", error);
            return {
              ...r,
              customer_name: "Error",
              customer_phone: "-",
            };
          }
        }),
      );

      res.json({
        reschedules: enrichedReschedules,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error("Error fetching reschedules:", error);
      res
        .status(500)
        .json({ message: "Failed to fetch reschedules", error: error.message });
    }
  });

  // Create a test reschedule record for debugging purposes
  app.get(
    "/api/create-test-reschedule",
    isAuthenticated,
    async (req: any, res) => {
      try {
        // Get the most recent booking to use as a reference
        const recentBookings = await storage.getAllBookings(1, 1);

        if (
          !recentBookings ||
          !recentBookings.bookings ||
          recentBookings.bookings.length === 0
        ) {
          return res
            .status(404)
            .json({ message: "No bookings found to create test reschedule" });
        }

        const booking = recentBookings.bookings[0];
        console.log("Creating test reschedule for booking:", booking.id);

        // Create a test reschedule record
        const testReschedule = await storage.createReschedule({
          bookingId: booking.id,
          oldDate: booking.bookingDate,
          oldTimeSlot: booking.timeSlot,
          newDate: new Date().toISOString().split("T")[0], // Today's date
          newTimeSlot: "18:00",
          reason: "Test reschedule record",
          createdBy: req.user.id,
        });

        res.json({
          message: "Test reschedule created successfully",
          reschedule: testReschedule,
        });
      } catch (error) {
        console.error("Error creating test reschedule:", error);
        res
          .status(500)
          .json({
            message: "Failed to create test reschedule",
            error: error.message,
          });
      }
    },
  );

  app.post("/api/reschedules", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { bookingId, newDate, newTimeSlot, reason } = req.body;

      if (!bookingId || !newDate || !newTimeSlot || !reason) {
        return res
          .status(400)
          .json({
            message: "bookingId, newDate, newTimeSlot and reason are required",
          });
      }

      // Fetch the booking to be rescheduled
      const booking = await storage.getBookingById(bookingId);
      if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
      }

      // Create reschedule record
      const reschedule = await storage.createReschedule({
        bookingId,
        oldDate: booking.bookingDate,
        oldTimeSlot: booking.timeSlot,
        newDate,
        newTimeSlot,
        reason,
        createdBy: userId,
        createdAt: new Date().toISOString(),
      });

      // Update booking with new date and timeSlot
      await storage.updateBooking(bookingId, {
        bookingDate: newDate,
        timeSlot: newTimeSlot,
      });

      // Log activity
      await storage.logActivity(
        userId,
        "UPDATE",
        "BOOKING",
        bookingId,
        `Rescheduled booking from ${booking.bookingDate} ${booking.timeSlot} to ${newDate} ${newTimeSlot} - Reason: ${reason}`,
      );

      res.status(201).json(reschedule);
    } catch (error) {
      console.error("Error creating reschedule:", error);
      res.status(500).json({ message: "Failed to create reschedule" });
    }
  });

  // Direct login endpoint for testing
  app.get("/api/direct-login", async (req: any, res) => {
    try {
      // Create a simple admin user
      const adminUser = {
        id: "admin-001",
        email: "admin@rosae.com",
        firstName: "Admin",
        lastName: "User",
        profileImageUrl: null,
        role: "admin",
      };

      // Create the user in the database using direct SQL
      try {
        console.log("Creating user in database:", adminUser);
        const isPostgreSQL = !!process.env.DATABASE_URL;

        if (isPostgreSQL) {
          // PostgreSQL: Use INSERT ... ON CONFLICT ... DO UPDATE
          await db.execute(sql.raw(`
            INSERT INTO users (id, email, first_name, last_name, profile_image_url, role, created_at, updated_at)
            VALUES ('${adminUser.id}', '${adminUser.email}', '${adminUser.firstName}', '${adminUser.lastName}', ${adminUser.profileImageUrl ? `'${adminUser.profileImageUrl}'` : 'NULL'}, '${adminUser.role}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON CONFLICT (id) DO UPDATE SET
              email = EXCLUDED.email,
              first_name = EXCLUDED.first_name,
              last_name = EXCLUDED.last_name,
              profile_image_url = EXCLUDED.profile_image_url,
              role = EXCLUDED.role,
              updated_at = CURRENT_TIMESTAMP
          `));
        } else {
          // SQLite: Use INSERT OR REPLACE
          await db.execute(sql.raw(`
            INSERT OR REPLACE INTO users (id, email, first_name, last_name, profile_image_url, role, created_at, updated_at)
            VALUES ('${adminUser.id}', '${adminUser.email}', '${adminUser.firstName}', '${adminUser.lastName}', ${adminUser.profileImageUrl ? `'${adminUser.profileImageUrl}'` : 'NULL'}, '${adminUser.role}', datetime('now'), datetime('now'))
          `));
        }
        console.log("User created successfully via SQL");
      } catch (dbError) {
        console.error("Error creating user in database:", dbError);
        // Continue anyway - the session will still work
      }

      // Set up the session directly
      req.session.user = {
        claims: {
          sub: adminUser.id,
          email: adminUser.email,
          first_name: adminUser.firstName,
          last_name: adminUser.lastName,
          profile_image_url: adminUser.profileImageUrl,
        },
        access_token: "dev-token",
      };

      // Save session explicitly before redirecting
      req.session.save((err: any) => {
        if (err) {
          console.error("Session save error:", err);
          return res.status(500).json({ message: "Session save failed" });
        }
        console.log("Session saved successfully:", req.session);
        // Respond with JSON instead of redirect for testing
        res.json({
          success: true,
          message: "Logged in successfully",
          user: adminUser,
        });
      });
    } catch (error) {
      console.error("Direct login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  // Auth routes
  app.get("/api/auth/user", async (req: any, res) => {
    try {
      // Check if user is authenticated via session
      const sessionUser = (req as any).session?.user;

      if (!sessionUser) {
        return res.status(401).json({ message: "Unauthorized - Please login" });
      }

      // Return the user data from session
      res.json({
        id: sessionUser.claims.sub,
        email: sessionUser.claims.email,
        firstName: sessionUser.claims.first_name,
        lastName: sessionUser.claims.last_name,
        profileImageUrl: sessionUser.claims.profile_image_url,
        role: "admin", // Default to admin for development
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Login route
  app.post("/api/auth/login", async (req, res) => {
    try {
      console.log("Login attempt:", req.body);
      const { email, password } = req.body;

      if (!email || !password) {
        console.log("Missing email or password");
        return res
          .status(400)
          .json({ message: "Email and password are required" });
      }

      console.log("Checking credentials:", { email, password });

      // Helper to set session and log login
      const finalizeLogin = async (user: any) => {
        (req as any).session.user = {
          claims: {
            sub: user.id,
            email: user.email,
            first_name: user.firstName,
            last_name: user.lastName,
            profile_image_url: user.profileImageUrl || null,
            role: user.role || "employee",
          },
          access_token: "dev-token",
        };
        console.log("Session set:", (req as any).session);

        // Save session explicitly
        return new Promise<void>((resolve, reject) => {
          (req as any).session.save((err: any) => {
            if (err) {
              console.error("Session save error:", err);
              reject(new Error("Failed to save session"));
            } else {
              console.log("Session saved successfully!");
              resolve();
            }
          });
        })
          .then(async () => {
            // Log login
            try {
              await storage.logLogin({
                userId: user.id,
                email: user.email,
                deviceType:
                  (req.headers["sec-ch-ua-platform"] as string) || null,
                userAgent: req.headers["user-agent"] as string,
                ipAddress:
                  (req.headers["x-forwarded-for"] as string) ||
                  ((req.socket.remoteAddress || null) as any),
              });
            } catch (e) {
              console.error("Failed to log login event:", e);
            }

            return res.json(user);
          })
          .catch((error) => {
            console.error("Login session save failed:", error);
            return res
              .status(500)
              .json({ message: "Failed to establish session" });
          });
      };

      // Check if it's admin login
      if (email === "admin@rosae.com" && password === "Rosae@spaces") {
        console.log("Admin credentials valid");
        const user = {
          id: "admin-001",
          email: "admin@rosae.com",
          firstName: "Admin",
          lastName: "User",
          role: "admin",
        };

        // Ensure admin user exists in database
        try {
          await storage.upsertUser({
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            profileImageUrl: null,
            role: user.role,
            active: true,
          });
          console.log("Admin user created/updated in database");
        } catch (dbError) {
          console.error("Error creating admin user in database:", dbError);
        }

        return await finalizeLogin(user);
      } else {
        // Check for employee login
        try {
          console.log("=== EMPLOYEE LOGIN DEBUG ===");
          console.log("Email provided:", email);
          console.log("Password provided:", password);

          const user = await storage.getUserByEmail(email);
          console.log(
            "Database lookup result:",
            user
              ? {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role,
                hasPasswordHash: !!user.passwordHash,
                passwordHashLength: user.passwordHash
                  ? user.passwordHash.length
                  : 0,
              }
              : "User not found",
          );

          if (user && user.passwordHash) {
            console.log("Attempting password comparison...");
            const isValidPassword = await bcrypt.compare(
              password,
              user.passwordHash,
            );
            console.log("Password comparison result:", isValidPassword);

            if (isValidPassword) {
              console.log("✅ Employee login successful for:", user.email);

              return await finalizeLogin({
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                profileImageUrl: user.profileImageUrl,
                role: user.role,
              });
            } else {
              console.log("❌ Invalid password for employee:", user.email);
              res.status(401).json({ message: "Invalid credentials" });
            }
          } else {
            console.log("❌ User not found or missing password hash");
            res.status(401).json({ message: "Invalid credentials" });
          }
        } catch (error) {
          console.error("❌ Error during employee login:", error);
          res.status(401).json({ message: "Invalid credentials" });
        }
      }
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  // Logout route
  app.post("/api/auth/logout", async (req: any, res) => {
    try {
      const userId = req.session?.user?.claims?.sub;
      if (userId) {
        try {
          await storage.logLogout(userId);
        } catch (e) {
          console.error("Failed to log logout:", e);
        }
      }
    } catch { }

    req.session.destroy((err: any) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  // Quick sign-in endpoint for customers by name + phone
  app.post("/api/auth/quick-signin", async (req: any, res) => {
    try {
      const { name, phone } = req.body || {};
      if (!phone || typeof phone !== "string") {
        return res.status(400).json({ message: "phone is required" });
      }
      // Basic rate limit by IP+phone (in-memory for now)
      (global as any).__qs ||= new Map<string, { count: number; ts: number }>();
      const key = `${req.ip}:${phone}`;
      const entry = (global as any).__qs.get(key) || {
        count: 0,
        ts: Date.now(),
      };
      if (Date.now() - entry.ts < 60_000 && entry.count >= 5) {
        return res
          .status(429)
          .json({ message: "Too many attempts. Try again later." });
      }
      entry.count = Date.now() - entry.ts > 60_000 ? 1 : entry.count + 1;
      entry.ts = Date.now() - entry.ts > 60_000 ? Date.now() : entry.ts;
      (global as any).__qs.set(key, entry);

      // Find bookings by phone
      const bookings = await storage.getBookingsByPhoneNumber(phone);
      if (!bookings?.length) {
        return res
          .status(404)
          .json({ message: "No bookings found for this phone" });
      }
      // Minimal pseudo-user session keyed by phone
      (req as any).session.user = {
        claims: {
          sub: `guest-${phone}`,
          email: `${phone}@guest.local`,
          first_name: name || "Guest",
          last_name: "",
          profile_image_url: null,
        },
        access_token: "guest-token",
      };
      res.json({ bookings });
    } catch (e) {
      console.error("quick-signin error", e);
      res.status(500).json({ message: "Failed to quick sign-in" });
    }
  });

  // Debug endpoint to check session
  app.get("/api/debug/session", async (req, res) => {
    const sessionUser = (req as any).session?.user;
    res.json({
      hasSession: !!sessionUser,
      sessionData: sessionUser
        ? {
          email: sessionUser.claims?.email,
          role: sessionUser.claims?.role,
          sub: sessionUser.claims?.sub,
        }
        : null,
    });
  });

  // Example webhook receiver (external systems can POST here if configured)
  app.post("/api/integrations/reviews-webhook", async (req, res) => {
    try {
      const { type, data } = req.body || {};
      if (type === "review.submitted" && data?.bookingId) {
        await storage.updateBooking(data.bookingId, {
          reviewFlag: true,
          updatedAt: new Date().toISOString(),
        });
      }
      res.json({ ok: true });
    } catch (e) {
      console.error("reviews webhook error", e);
      res.status(500).json({ ok: false });
    }
  });

  // Admin utility: clear all data except users and configurations
  app.post("/api/admin/clear-data", async (req: any, res) => {
    try {
      const sessionUser = req.session?.user;
      const email = sessionUser?.claims?.email as string | undefined;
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

  // Reviews API
  app.get("/api/reviews/config", async (req, res) => {
    try {
      // prevent caches from serving stale null
      res.set("Cache-Control", "no-store");

      // Support multiple env names for flexibility
      const get = (k: string) => (process.env as any)?.[k];
      let reviewOverride =
        get("REVIEW_OVERRIDE") ||
        get("GOOGLE_REVIEW_URL") ||
        get("REVIEW_URL") ||
        undefined;
      let placeId = get("PLACE_ID") || get("GOOGLE_PLACE_ID") || undefined;
      console.log(
        `[reviews/config] env reviewOverride=${reviewOverride || "<undefined>"} placeId=${placeId || "<undefined>"}`,
      );

      // Fallback: read from .env using process.cwd() and dist-relative path
      if (!reviewOverride && !placeId) {
        try {
          const { fileURLToPath } = await import("url");
          const path = await import("path");
          const fs = await import("fs");
          const cwdEnv = path.resolve(process.cwd(), ".env");
          const here = fileURLToPath(import.meta.url);
          const hereDir = path.dirname(here);
          const distEnv = path.resolve(hereDir, "..", ".env");
          const candidates = [cwdEnv, distEnv];
          console.log(
            `[reviews/config] probing .env candidates: ${candidates.join(", ")}`,
          );
          for (const p of candidates) {
            if (fs.existsSync(p)) {
              console.log(`[reviews/config] reading env from: ${p}`);
              const content = await fs.promises.readFile(p, "utf-8");
              for (const line of content.split(/\r?\n/)) {
                const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+)\s*$/);
                if (m) {
                  const key = m[1];
                  const val = m[2].replace(/^['\"]|['\"]$/g, "");
                  if (
                    (key === "REVIEW_OVERRIDE" ||
                      key === "GOOGLE_REVIEW_URL" ||
                      key === "REVIEW_URL") &&
                    !reviewOverride
                  )
                    reviewOverride = val;
                  if (
                    (key === "PLACE_ID" || key === "GOOGLE_PLACE_ID") &&
                    !placeId
                  )
                    placeId = val;
                }
              }
              if (reviewOverride || placeId) break;
            }
          }
        } catch (e) {
          console.log("[reviews/config] fallback .env read failed", e);
        }
      }

      const reviewUrl = reviewOverride
        ? reviewOverride
        : placeId
          ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`
          : null;
      console.log(
        `[reviews/config] resolved reviewUrl=${reviewUrl || "<null>"}`,
      );
      return res.json({ reviewUrl });
    } catch (e) {
      res.set("Cache-Control", "no-store");
      console.log("[reviews/config] error", e);
      return res.json({ reviewUrl: null });
    }
  });

  app.post("/api/reviews/request", async (req: any, res) => {
    try {
      const { bookingId } = req.body || {};
      if (!bookingId)
        return res.status(400).json({ message: "bookingId is required" });
      const booking = await storage.getBookingById(bookingId);
      if (!booking)
        return res.status(404).json({ message: "Booking not found" });
      const review = await storage.createReviewRequest({
        bookingId,
        name: booking.customerName,
        phone: booking.phoneNumber,
      });
      const base =
        process.env.PUBLIC_BASE_URL || req.protocol + "://" + req.get("host");
      const get = (k: string) => (process.env as any)?.[k];
      const reviewOverride =
        get("REVIEW_OVERRIDE") ||
        get("GOOGLE_REVIEW_URL") ||
        get("REVIEW_URL") ||
        undefined;
      const placeId = get("PLACE_ID") || get("GOOGLE_PLACE_ID") || undefined;
      const reviewUrl = reviewOverride
        ? reviewOverride
        : placeId
          ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`
          : `${base}/reviews?token=${encodeURIComponent(review.token)}`;
      return res.json({ token: review.token, reviewUrl, review });
    } catch (e) {
      console.error("reviews/request error", e);
      return res
        .status(500)
        .json({ message: "Failed to create review request" });
    }
  });

  app.post("/api/reviews/confirm", async (req: any, res) => {
    try {
      const { token, note } = req.body || {};
      if (!token) return res.status(400).json({ message: "token is required" });
      // Defensive: trim and strip wrapping quotes to avoid copy/paste artifacts
      const t = String(token)
        .trim()
        .replace(/^['"]|['"]$/g, "");
      const review = await storage.getReviewByToken(t);
      if (!review) return res.status(404).json({ message: "Invalid token" });
      // Token expiry: 72 hours
      const requestedAt = new Date(review.requestedAt || Date.now());
      if (Date.now() - requestedAt.getTime() > 72 * 60 * 60 * 1000) {
        return res.status(410).json({ message: "Token expired" });
      }
      const updated = await storage.markReviewSubmitted(t, { note });
      // Mark booking flag
      if (review.bookingId) {
        await storage.updateBooking(review.bookingId, {
          reviewFlag: true,
          updatedAt: new Date().toISOString(),
        });
      }
      // Emit internal webhook/event
      try {
        console.log("event: review.submitted", {
          reviewId: updated?.id,
          bookingId: review.bookingId,
        });
        // Example webhook call (disabled by default)
        const webhook = process.env.REVIEWS_WEBHOOK_URL;
        if (webhook) {
          fetch(webhook, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: "review.submitted",
              data: { reviewId: updated?.id, bookingId: review.bookingId },
            }),
          }).catch(() => { });
        }
      } catch { }
      return res.json({ success: true });
    } catch (e) {
      console.error("reviews/confirm error", e);
      return res.status(500).json({ message: "Failed to confirm review" });
    }
  });

  // Check auth status
  app.get("/api/auth/status", async (req, res) => {
    const sessionUser = (req as any).session?.user;

    // Debug logging for session issues
    console.log("=== Auth Status Debug ===");
    console.log("Session ID:", (req as any).session?.id);
    console.log("Session exists:", !!(req as any).session);
    console.log("Session user exists:", !!sessionUser);
    console.log("Cookies received:", req.headers.cookie);
    if (sessionUser) {
      console.log("Session user claims:", sessionUser.claims);
    }
    console.log("========================");

    if (sessionUser && sessionUser.claims) {
      try {
        // First try to get the user by ID (sub claim)
        let user = null;
        if (sessionUser.claims.sub) {
          user = await storage.getUser(sessionUser.claims.sub);
        }

        // If not found by ID, try by email
        if (!user && sessionUser.claims.email) {
          user = await storage.getUserByEmail(sessionUser.claims.email);
        }

        const userData = {
          id: sessionUser.claims.sub,
          email: sessionUser.claims.email,
          firstName: sessionUser.claims.first_name,
          lastName: sessionUser.claims.last_name,
          profileImageUrl: sessionUser.claims.profile_image_url,
          role:
            user?.role ||
            (sessionUser.claims.email === "admin@rosae.com" ||
              sessionUser.claims.email === "rosaeleisure@gmail.com"
              ? "admin"
              : "employee"),
        };
        res.json({ authenticated: true, user: userData });
      } catch (error) {
        console.error("Error fetching user data:", error);
        // Fallback to session data
        const userData = {
          id: sessionUser.claims.sub,
          email: sessionUser.claims.email,
          firstName: sessionUser.claims.first_name,
          lastName: sessionUser.claims.last_name,
          profileImageUrl: sessionUser.claims.profile_image_url,
          role:
            sessionUser.claims.email === "admin@rosae.com" ||
              sessionUser.claims.email === "rosaeleisure@gmail.com"
              ? "admin"
              : "employee",
        };
        res.json({ authenticated: true, user: userData });
      }
    } else {
      res.json({ authenticated: false });
    }
  });

  // Get users with pagination and filters for management (admin only)
  app.get("/api/users/manage", isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = req.user;

      if (
        currentUser.claims.email !== "admin@rosae.com" &&
        currentUser.claims.email !== "rosaeleisure@gmail.com"
      ) {
        return res
          .status(403)
          .json({ message: "Only admins can view all users" });
      }

      const {
        page = "1",
        pageSize = "20",
        email,
        role,
        active,
      } = req.query as any;
      const p = Number(page) || 1;
      const ps = Math.min(100, Number(pageSize) || 20);
      const result = await storage.listUsers({
        page: p,
        pageSize: ps,
        email: email || undefined,
        role: role || undefined,
        active: active === undefined ? undefined : active === "true",
      });
      res.json(result);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Update a user (admin only)
  app.patch("/api/users/:id", isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = req.user;
      if (currentUser.claims.email !== "admin@rosae.com") {
        return res
          .status(403)
          .json({ message: "Only admins can update users" });
      }
      const { id } = req.params as any;
      const update = req.body || {};
      // Prevent email duplication and protect admin account email change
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

  // Soft delete / deactivate a user (admin only)
  app.delete("/api/users/:id", isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = req.user;
      if (currentUser.claims.email !== "admin@rosae.com") {
        return res
          .status(403)
          .json({ message: "Only admins can delete users" });
      }
      const { id } = req.params as any;
      if (id === "admin-001")
        return res.status(400).json({ message: "Cannot delete primary admin" });
      await storage.deactivateUser(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // Notifications
  app.get("/api/notifications", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const rows = await storage.listNotifications(userId);
      res.json(rows);
    } catch (error) {
      console.error("Error listing notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.patch(
    "/api/notifications/:id/read",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const { id } = req.params as any;
        const { isRead } = req.body || {};
        const result = await storage.markNotificationRead(id, Boolean(isRead));
        res.json(result);
      } catch (error) {
        console.error("Error updating notification:", error);
        res.status(500).json({ message: "Failed to update notification" });
      }
    },
  );

  // Login tracker routes (admin)
  app.get("/api/login-tracker", isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = req.user;
      const isAdmin = currentUser.claims.email === "admin@rosae.com";

      let { startDate, endDate, userId, email, page, pageSize } =
        req.query as any;

      // Non-admins can only view their own login records
      if (!isAdmin) {
        userId = currentUser.claims.sub;
        email = currentUser.claims.email;
      }

      const result = await storage.listLogins({
        startDate,
        endDate,
        userId,
        email,
        page: page ? Number(page) : 1,
        pageSize: pageSize ? Number(pageSize) : 20,
      });
      res.json(result);
    } catch (error) {
      console.error("Error fetching login tracker:", error);
      res.status(500).json({ message: "Failed to fetch login tracker" });
    }
  });

  // Create new user (admin only)
  app.post("/api/users", isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = req.user;
      if (currentUser.claims.email !== "admin@rosae.com") {
        return res
          .status(403)
          .json({ message: "Only admins can create users" });
      }

      const {
        email,
        password,
        firstName,
        lastName,
        role = "employee",
      } = req.body;

      if (!email || !password || !firstName || !lastName) {
        return res.status(400).json({
          message: "Email, password, first name, and last name are required",
        });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res
          .status(400)
          .json({ message: "User with this email already exists" });
      }

      // Create new user
      const newUser = await storage.createUser({
        email,
        password,
        firstName,
        lastName,
        role,
      });

      res.status(201).json(newUser);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  // Admin routes for admin panel
  app.get("/api/admin/users", isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = req.user;
      if (currentUser.claims.email !== "admin@rosae.com") {
        return res
          .status(403)
          .json({ message: "Only admins can access admin panel" });
      }

      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching admin users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.patch(
    "/api/admin/users/:userId/role",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const currentUser = req.user;
        if (currentUser.claims.email !== "admin@rosae.com") {
          return res
            .status(403)
            .json({ message: "Only admins can update user roles" });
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
    },
  );

  // Debug route to check all users (remove in production)
  app.get("/api/debug/users", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      console.log("=== DEBUG: All users in database ===");
      users.forEach((user) => {
        console.log({
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          hasPassword: !!user.passwordHash,
          passwordLength: user.passwordHash ? user.passwordHash.length : 0,
        });
      });
      res.json(users);
    } catch (error) {
      console.error("Error fetching users for debug:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Configuration management routes
  app.get("/api/config", async (req, res) => {
    try {
      const config = await storage.getConfig();
      res.json(config);
    } catch (error) {
      console.error("Error fetching config:", error);
      res.status(500).json({ message: "Failed to fetch configuration" });
    }
  });

  app.post("/api/config", isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = req.user;

      // Check if user is admin or employee by role or email
      const userRole = await storage.getUser(currentUser.claims.sub);
      if (
        !userRole ||
        (userRole.role !== "admin" &&
          userRole.role !== "employee" &&
          currentUser.claims.email !== "admin@rosae.com")
      ) {
        return res
          .status(403)
          .json({
            message: "Only admins and employees can update configuration",
          });
      }

      const {
        theatres,
        timeSlots,
        expenseCategories,
        expenseCreators,
        generalSettings,
        bookingSettings,
        integrationSettings,
      } = req.body;
      const userId = currentUser.claims.sub;
      const config = await storage.updateConfig(
        {
          theatres,
          timeSlots,
          expenseCategories,
          expenseCreators,
          generalSettings,
          bookingSettings,
          integrationSettings,
        },
        userId,
      );
      res.json(config);
    } catch (error) {
      console.error("Error updating config:", error);
      res.status(500).json({ message: "Failed to update configuration" });
    }
  });

  // Google Calendar sync endpoint
  app.post("/api/calendar/sync", isAuthenticated, async (req: any, res) => {
    try {
      const { syncGoogleCalendarToBookings } = await import("./calendar-sync");
      const options = req.body || {};
      const result = await syncGoogleCalendarToBookings(options);
      res.json(result);
    } catch (error) {
      console.error("Calendar sync error:", error);
      res.status(500).json({
        ok: false,
        message: "Failed to sync calendar",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // Test calendar parsing endpoint (for validation)
  app.post(
    "/api/calendar/test-parsing",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const { testEventParsing } = await import("./calendar-sync");
        const results = testEventParsing();
        res.json({ ok: true, ...results });
      } catch (error) {
        console.error("Calendar parsing test error:", error);
        res.status(500).json({
          ok: false,
          message: "Failed to run parsing tests",
          error: error instanceof Error ? error.message : String(error),
        });
      }
    },
  );

  // Delete user (admin only)
  app.delete("/api/users/:userId", isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = req.user;
      if (currentUser.claims.email !== "admin@rosae.com") {
        return res
          .status(403)
          .json({ message: "Only admins can delete users" });
      }

      const { userId } = req.params;

      // Prevent deleting the main admin
      if (userId === "admin-001") {
        return res
          .status(400)
          .json({ message: "Cannot delete the main administrator" });
      }

      await storage.deleteUser(userId);
      res.json({ message: "User deleted successfully" });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // Booking routes

  // Search bookings by phone (optionally filter client-side by date/time)
  app.get("/api/bookings/search", isAuthenticated, async (req: any, res) => {
    try {
      const phone = String(req.query.phone || "").trim();
      if (!phone) {
        return res.json([]);
      }
      const rows = await storage.getBookingsByPhoneNumber(phone);

      // Fix phone number display issue: if phone number is in customer_name field, move it to phone_number
      const fixedRows = rows.map((booking) => {
        const customerName =
          booking.customerName || booking.customer_name || "";
        const phoneNumber = booking.phoneNumber || booking.phone_number || "";

        // Check if customer name looks like a phone number (10 digits)
        const phoneRegex = /^\d{10}$/;
        if (phoneRegex.test(customerName) && !phoneNumber) {
          return {
            ...booking,
            customerName: booking.customer_name || "Walk-in", // Set to default name
            customer_name: "Walk-in",
            phoneNumber: customerName,
            phone_number: customerName,
          };
        }

        return booking;
      });

      res.json(fixedRows);
    } catch (error) {
      console.error("Error searching bookings by phone:", error);
      res.status(500).json({ message: "Failed to search bookings" });
    }
  });

  // -------------------- PAYROLL ROUTES --------------------
  // Settings
  app.get("/api/payroll/settings", isAuthenticated, async (req: any, res) => {
    try {
      const employeeId = (req.query.employeeId as string) || undefined;
      const s = await storage.getEffectivePayrollSettings(employeeId);
      res.json(s || {});
    } catch (e: any) {
      res
        .status(500)
        .json({ message: e.message || "Failed to fetch settings" });
    }
  });
  app.post("/api/payroll/settings", isAuthenticated, async (req: any, res) => {
    try {
      const dbUser = await storage.getUser(req.user.claims.sub);
      if ((dbUser?.role || "employee") !== "admin")
        return res.status(403).json({ message: "Admins only" });
      const body = req.body || {};
      if (body.employeeId) {
        const saved = await storage.upsertEmployeePayrollSettings(
          body,
          req.user.claims.sub,
        );
        return res.json(saved);
      }
      const saved = await storage.upsertPayrollSettings(
        body,
        req.user.claims.sub,
      );
      res.json(saved);
    } catch (e: any) {
      res
        .status(500)
        .json({ message: e.message || "Failed to update settings" });
    }
  });

  // Employee Profiles
  app.get("/api/payroll/employees", isAuthenticated, async (_req: any, res) => {
    try {
      res.json(await storage.listEmployeeProfiles());
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });
  app.post("/api/payroll/employees", isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const dbUser = await storage.getUser(user.claims.sub);
      if ((dbUser?.role || "employee") !== "admin")
        return res.status(403).json({ message: "Admins only" });
      const saved = await storage.upsertEmployeeProfile(req.body || {});
      res.json(saved);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // Commissions
  app.get(
    "/api/payroll/commissions",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const requester = await storage.getUser(req.user.claims.sub);
        const employeeId =
          (requester?.role === "admin"
            ? (req.query.employeeId as string)
            : req.user.claims.sub) || req.user.claims.sub;
        const month = (req.query.month as string) || undefined;
        const rows = await storage.listCommissions(employeeId, month);
        res.json(rows);
      } catch (e: any) {
        res.status(500).json({ message: e.message });
      }
    },
  );
  app.post(
    "/api/payroll/commissions",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const requester = await storage.getUser(req.user.claims.sub);
        if ((requester?.role || "employee") !== "admin")
          return res.status(403).json({ message: "Admins only" });
        const body = req.body || {};
        const saved = await storage.addCommission({
          employeeId: body.employeeId,
          month: body.month,
          amount: Number(body.amount || 0),
          description: body.description,
          date: body.date || new Date().toISOString().slice(0, 10),
          type: "manual",
        });
        res.status(201).json(saved);
      } catch (e: any) {
        res.status(500).json({ message: e.message });
      }
    },
  );
  app.get(
    "/api/payroll/commission-rules",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const employeeId =
          (req.query.employeeId as string) || req.user.claims.sub;
        const requester = await storage.getUser(req.user.claims.sub);
        if (
          employeeId !== req.user.claims.sub &&
          (requester?.role || "employee") !== "admin"
        )
          return res.status(403).json({ message: "Forbidden" });
        res.json(await storage.listCommissionRules(employeeId));
      } catch (e: any) {
        res.status(500).json({ message: e.message });
      }
    },
  );
  app.post(
    "/api/payroll/commission-rules",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const requester = await storage.getUser(req.user.claims.sub);
        if ((requester?.role || "employee") !== "admin")
          return res.status(403).json({ message: "Admins only" });
        res.status(201).json(await storage.addCommissionRule(req.body));
      } catch (e: any) {
        res.status(500).json({ message: e.message });
      }
    },
  );

  // Overtime
  app.get("/api/payroll/overtime", isAuthenticated, async (req: any, res) => {
    try {
      const requester = await storage.getUser(req.user.claims.sub);
      const employeeId =
        (requester?.role === "admin"
          ? (req.query.employeeId as string)
          : req.user.claims.sub) || req.user.claims.sub;
      const month = (req.query.month as string) || undefined;
      const status = (req.query.status as string) || undefined;
      res.json(
        await storage.listOvertimeRequests({ employeeId, month, status }),
      );
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });
  app.post("/api/payroll/overtime", isAuthenticated, async (req: any, res) => {
    try {
      const body = req.body || {};
      const saved = await storage.submitOvertimeRequest({
        employeeId: req.user.claims.sub,
        month: body.month,
        hours: Number(body.hours || 0),
        reason: body.reason,
      });
      res.status(201).json(saved);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });
  app.patch(
    "/api/payroll/overtime/:id/approve",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const requester = await storage.getUser(req.user.claims.sub);
        if ((requester?.role || "employee") !== "admin")
          return res.status(403).json({ message: "Admins only" });
        res.json(
          await storage.approveOvertimeRequest(
            req.params.id,
            req.user.claims.sub,
          ),
        );
      } catch (e: any) {
        res.status(500).json({ message: e.message });
      }
    },
  );
  app.patch(
    "/api/payroll/overtime/:id/reject",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const requester = await storage.getUser(req.user.claims.sub);
        if ((requester?.role || "employee") !== "admin")
          return res.status(403).json({ message: "Admins only" });
        res.json(
          await storage.rejectOvertimeRequest(
            req.params.id,
            req.user.claims.sub,
            req.body?.reason,
          ),
        );
      } catch (e: any) {
        res.status(500).json({ message: e.message });
      }
    },
  );

  // Monthly adjustments
  app.get(
    "/api/payroll/monthly-adjustments",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const requester = await storage.getUser(req.user.claims.sub);
        if ((requester?.role || "employee") !== "admin")
          return res.status(403).json({ message: "Admins only" });
        const employeeId = String(req.query.employeeId || "");
        const month = String(req.query.month || "");
        if (!employeeId || !/^\d{4}-\d{2}$/.test(month))
          return res
            .status(400)
            .json({ message: "employeeId and month are required" });
        const row = await storage.getMonthlyAdjustment(employeeId, month);
        res.json(row || { employeeId, month, overtimeAllowance: 0 });
      } catch (e: any) {
        res.status(500).json({ message: e.message });
      }
    },
  );
  app.post(
    "/api/payroll/monthly-adjustments",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const requester = await storage.getUser(req.user.claims.sub);
        if ((requester?.role || "employee") !== "admin")
          return res.status(403).json({ message: "Admins only" });
        const {
          employeeId,
          month,
          overtimeAllowance,
          leavesDays,
          lopDays,
          basicAmount,
          commissionAmount,
        } = req.body || {};
        if (!employeeId || !/^\d{4}-\d{2}$/.test(month))
          return res
            .status(400)
            .json({ message: "employeeId and month are required" });
        const saved = await storage.upsertMonthlyAdjustment({
          employeeId,
          month,
          overtimeAllowance: Number(overtimeAllowance || 0),
          leavesDays: Number(leavesDays || 0),
          lopDays: Number(lopDays || 0),
          basicAmount: Number(basicAmount || 0),
          commissionAmount: Number(commissionAmount || 0),
        });
        res.json(saved);
      } catch (e: any) {
        res.status(500).json({ message: e.message });
      }
    },
  );

  // Payslips
  app.get("/api/payroll/payslips", isAuthenticated, async (req: any, res) => {
    try {
      const requester = await storage.getUser(req.user.claims.sub);
      const employeeId =
        (requester?.role === "admin"
          ? (req.query.employeeId as string)
          : req.user.claims.sub) || req.user.claims.sub;
      const month = (req.query.month as string) || undefined;
      res.json(await storage.listPayslips({ employeeId, month }));
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });
  app.post(
    "/api/payroll/payslips/generate",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const requester = await storage.getUser(req.user.claims.sub);
        if ((requester?.role || "employee") !== "admin")
          return res.status(403).json({ message: "Admins only" });
        const { employeeId, month, leaves, lopDays } = req.body || {};
        if (!month)
          return res.status(400).json({ message: "month is required" });
        const { generatePayslipForEmployeeMonth } = await import("./payslip");
        if (employeeId) {
          const out = await generatePayslipForEmployeeMonth({
            employeeId,
            month,
            createdBy: req.user.claims.sub,
            skipPdf: true,
            leaves: Number(leaves || 0),
            lopDays: Number(lopDays || 0),
          });
          return res.json(out);
        }
        // bulk for all active profiles
        const profiles = await storage.listEmployeeProfiles();
        const results: any[] = [];
        for (const p of profiles as any[]) {
          try {
            const r = await generatePayslipForEmployeeMonth({
              employeeId: p.userId,
              month,
              createdBy: req.user.claims.sub,
              skipPdf: true,
            });
            results.push({ employeeId: p.userId, ok: true, id: (r as any).id });
          } catch (e: any) {
            results.push({
              employeeId: p.userId,
              ok: false,
              error: e?.message || "failed",
            });
          }
        }
        res.json({ ok: true, results });
      } catch (e: any) {
        res.status(500).json({ message: e.message });
      }
    },
  );
  app.get(
    "/api/payroll/payslips/:id/download",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const row = await storage.getPayslipById(req.params.id);
        if (!row) return res.status(404).json({ message: "Not found" });
        const requester = await storage.getUser(req.user.claims.sub);
        if (
          (requester?.role || "employee") !== "admin" &&
          (row as any).employeeId !== req.user.claims.sub
        ) {
          return res.status(403).json({ message: "Forbidden" });
        }
        const { generatePayslipPdfBuffer } = await import("./payslip");
        const { filename, buffer } = await generatePayslipPdfBuffer(
          req.params.id,
        );
        await storage.recordPayslipDownload(req.params.id, req.user.claims.sub);
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="${filename}"`,
        );
        res.send(buffer);
      } catch (e: any) {
        res.status(e.status || 500).json({ message: e.message });
      }
    },
  );

  // Bulk ZIP download for monthly payslips (admin only)
  app.get(
    "/api/payroll/payslips/zip",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const requester = await storage.getUser(req.user.claims.sub);
        if ((requester?.role || "employee") !== "admin")
          return res.status(403).json({ message: "Admins only" });
        const month = String(req.query.month || "").trim();
        if (!/^\d{4}-\d{2}$/.test(month))
          return res
            .status(400)
            .json({ message: "month (YYYY-MM) is required" });

        const baseDir = path.resolve(process.cwd(), "uploads", "payslips");
        // Stream zip
        res.setHeader("Content-Type", "application/zip");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="payslips-${month}.zip"`,
        );
        const archive = archiver("zip", { zlib: { level: 9 } });
        archive.on("error", (err) => {
          try {
            res.status(500).end();
          } catch { }
        });
        archive.pipe(res);

        // Include all employee subdirs that have this month
        const listEmployees = fs.existsSync(baseDir)
          ? fs.readdirSync(baseDir)
          : [];
        let added = 0;
        for (const emp of listEmployees) {
          const empDir = path.join(baseDir, emp);
          try {
            const files = fs
              .readdirSync(empDir)
              .filter((f) => f.startsWith(`${month}-v`) && f.endsWith(".pdf"));
            for (const file of files) {
              const full = path.join(empDir, file);
              archive.file(full, { name: `${emp}/${file}` });
              added++;
            }
          } catch { }
        }

        if (added === 0) {
          // finalize empty archive gracefully
          archive.append("No payslips found for this month", {
            name: "README.txt",
          });
        }
        await archive.finalize();
      } catch (e: any) {
        console.error("zip error", e);
        try {
          res
            .status(500)
            .json({ message: e.message || "Failed to generate ZIP" });
        } catch { }
      }
    },
  );

  // Create refund request (employee/admin)
  app.post(
    "/api/bookings/:id/refund-request",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const requesterId = req.user.claims.sub;
        const { id } = req.params as any;
        const { amount, reason, raisedBy } = req.body || {};
        if (typeof amount !== "number" || amount < 0.01 || !reason) {
          return res
            .status(400)
            .json({ message: "amount (number) and reason are required" });
        }
        const booking = await storage.getBookingById(id);
        if (!booking)
          return res.status(404).json({ message: "Booking not found" });

        const created = await storage.createRefundRequest({
          bookingId: id,
          amount,
          reason,
          requestedBy: requesterId,
          raisedBy,
        });

        // Notify admins
        try {
          const admins = await storage.getAllUsers();
          for (const u of admins as any[]) {
            if ((u as any).role === "admin") {
              await storage.createNotification({
                userId: (u as any).id,
                title: "Refund Request",
                body: `${booking.customerName} • ₹${amount} • ${reason}`,
                type: "refund",
                relatedType: "refund_request",
                relatedId: (created as any).id,
              });
            }
          }
        } catch { }

        res.status(201).json(created);
      } catch (error) {
        console.error("Error creating refund request:", error);
        res.status(500).json({ message: "Failed to create refund request" });
      }
    },
  );

  // List refund requests (optionally by status)
  app.get("/api/refund-requests", isAuthenticated, async (req: any, res) => {
    try {
      const status = (req.query.status as any) || undefined;
      const rows = await storage.listRefundRequests({ status });
      res.json(rows);
    } catch (error) {
      console.error("Error listing refund requests:", error);
      res.status(500).json({ message: "Failed to list refund requests" });
    }
  });

  // Approve refund (admin only)
  app.patch(
    "/api/refund-requests/:id/approve",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const user = req.user;
        const isAdmin =
          user?.claims?.email === "admin@rosae.com" ||
          user?.claims?.role === "admin";
        if (!isAdmin)
          return res
            .status(403)
            .json({ message: "Only admins can approve refunds" });

        const { id } = req.params as any;
        const updated = await storage.approveRefundRequest(id, user.claims.sub);
        if (!updated)
          return res.status(404).json({ message: "Refund request not found" });
        res.json(updated);
      } catch (error) {
        console.error("Error approving refund request:", error);
        res.status(500).json({ message: "Failed to approve refund request" });
      }
    },
  );

  // Reject refund (admin only)
  app.patch(
    "/api/refund-requests/:id/reject",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const user = req.user;
        const isAdmin =
          user?.claims?.email === "admin@rosae.com" ||
          user?.claims?.role === "admin";
        if (!isAdmin)
          return res
            .status(403)
            .json({ message: "Only admins can reject refunds" });

        const { id } = req.params as any;
        const updated = await storage.rejectRefundRequest(id, user.claims.sub);
        if (!updated)
          return res.status(404).json({ message: "Refund request not found" });
        res.json(updated);
      } catch (error) {
        console.error("Error rejecting refund request:", error);
        res.status(500).json({ message: "Failed to reject refund request" });
      }
    },
  );

  // Daily Income routes
  app.get("/api/daily-income", isAuthenticated, async (req: any, res) => {
    try {
      const { startDate, endDate, paymentType } = req.query as any;
      const rows = await storage.listDailyIncome({
        startDate,
        endDate,
        paymentType,
      });
      res.json(rows);
    } catch (error) {
      console.error("Error listing daily income:", error);
      res.status(500).json({ message: "Failed to list daily income" });
    }
  });
  app.post("/api/daily-income", isAuthenticated, async (req: any, res) => {
    try {
      const row = await storage.createDailyIncome(req.body);
      res.status(201).json(row);
    } catch (error) {
      console.error("Error creating daily income:", error);
      res.status(500).json({ message: "Failed to create daily income" });
    }
  });
  app.put("/api/daily-income/:id", isAuthenticated, async (req: any, res) => {
    try {
      const updated = await storage.updateDailyIncome(req.params.id, req.body);
      res.json(updated);
    } catch (error) {
      console.error("Error updating daily income:", error);
      res.status(500).json({ message: "Failed to update daily income" });
    }
  });
  app.delete(
    "/api/daily-income/:id",
    isAuthenticated,
    async (req: any, res) => {
      try {
        await storage.deleteDailyIncome(req.params.id);
        res.json({ ok: true });
      } catch (error) {
        console.error("Error deleting daily income:", error);
        res.status(500).json({ message: "Failed to delete daily income" });
      }
    },
  );

  // Sync Daily Income from bookings (compute adjustedRevenue and refundTotal)
  app.post("/api/daily-income/sync", isAuthenticated, async (req: any, res) => {
    try {
      const { startDate, endDate, mode } = req.body || {};
      const out = await storage.syncDailyIncomeFromBookings({
        startDate,
        endDate,
        mode,
      });
      res.json(out);
    } catch (error) {
      console.error("Error syncing daily income:", error);
      res.status(500).json({ message: "Failed to sync daily income" });
    }
  });

  // Find duplicate booking by phone, date and timeslot
  app.get(
    "/api/bookings/find-duplicate",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const { phone, date, timeSlot } = req.query;

        if (!phone || !date || !timeSlot) {
          return res.status(400).json({ error: "Missing required parameters" });
        }

        const booking = await storage.getBookingByPhoneDateAndSlot(
          String(phone),
          String(date),
          String(timeSlot),
        );

        return res.json({ booking });
      } catch (error) {
        console.error("Error finding duplicate booking:", error);
        return res.status(500).json({ error: "Server error" });
      }
    },
  );

  app.post("/api/bookings", isAuthenticated, async (req: any, res) => {
    try {
      console.log("Session:", req.session);
      console.log("User from request:", req.user);
      const userId = req.user.claims.sub;
      console.log("User ID from session:", userId);
      console.log("Raw booking data:", req.body);

      // Pre-normalize incoming payload to be tolerant to CSV imports
      const raw = req.body || {};
      const str = (v: any) => (v === null || v === undefined ? "" : String(v));
      const trim = (v: any) => str(v).trim();
      const isEmptyLike = (v: any) => {
        const s = trim(v).toLowerCase();
        return (
          s === "" ||
          s === "n/a" ||
          s === "na" ||
          s === "null" ||
          s === "undefined" ||
          s === "-" ||
          s === "--"
        );
      };
      const toNum = (v: any) => {
        const n = Number(str(v).replace(/[^0-9.\-]/g, ""));
        return isNaN(n) ? 0 : n;
      };
      const normalizeDate = (v: any) => {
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

      const pre: any = {
        ...raw,
      };
      // Default customer name
      if (isEmptyLike(pre.customerName)) pre.customerName = "Walk-in";
      // Normalize date
      if (pre.bookingDate) pre.bookingDate = normalizeDate(pre.bookingDate);
      // Normalize and validate phone number
      if (pre.phoneNumber) {
        let phone = String(pre.phoneNumber).trim();
        let isValidPhone = true;

        // Remove +91 prefix
        if (phone.startsWith("+91")) {
          phone = phone.substring(3).trim();
        }
        // Remove leading 0
        if (phone.startsWith("0")) {
          phone = phone.substring(1);
        }
        // Remove spaces and special characters
        phone = phone.replace(/[\s\-\(\)\.]/g, "");

        // Validate the cleaned phone number
        if (!/^\d{10}$/.test(phone)) {
          isValidPhone = false;
          phone = "";
        }

        pre.phoneNumber = phone || null;

        // If phone number is invalid, return error
        if (String(pre.phoneNumber).trim() && !isValidPhone) {
          return res.status(400).json({
            message: "Invalid phone number format in CSV import",
            details:
              "Phone numbers must be exactly 10 digits after removing spaces and special characters",
            suggestion: "Please check the phone number column in your CSV file",
          });
        }
      }
      // Coerce numeric fields
      if (pre.guests !== undefined) pre.guests = toNum(pre.guests);
      if (pre.totalAmount !== undefined)
        pre.totalAmount = toNum(pre.totalAmount);
      if (pre.cashAmount !== undefined) pre.cashAmount = toNum(pre.cashAmount);
      if (pre.upiAmount !== undefined) pre.upiAmount = toNum(pre.upiAmount);
      if (pre.snacksAmount !== undefined)
        pre.snacksAmount = toNum(pre.snacksAmount);
      if (pre.snacksCash !== undefined) pre.snacksCash = toNum(pre.snacksCash);
      if (pre.snacksUpi !== undefined) pre.snacksUpi = toNum(pre.snacksUpi);
      // If total is missing but parts are present, set total
      if (
        (!pre.totalAmount || pre.totalAmount === 0) &&
        (pre.cashAmount || pre.upiAmount)
      ) {
        pre.totalAmount = toNum(pre.cashAmount) + toNum(pre.upiAmount);
      }

      const bookingData = insertBookingSchema.parse(pre);
      console.log("Parsed booking data:", bookingData);

      // Calculate repeat customer count if phone number is provided
      let repeatCount = 0;
      if (bookingData.phoneNumber) {
        try {
          const existingBookings = await storage.getBookingsByPhoneNumber(
            bookingData.phoneNumber,
          );
          repeatCount = existingBookings.length;
          console.log(
            `Found ${repeatCount} existing bookings for phone number: ${bookingData.phoneNumber}`,
          );
        } catch (error) {
          console.warn("Error counting repeat bookings:", error);
          // Continue with repeatCount = 0 if there's an error
        }
      }

      // Add repeat count to booking data
      const bookingDataWithRepeat = {
        ...bookingData,
        repeatCount,
      };

      // Validate that cash + UPI equals total amount
      const totalPaid = bookingData.cashAmount + bookingData.upiAmount;
      const snacksPaid =
        (bookingData.snacksCash || 0) + (bookingData.snacksUpi || 0);

      if (Math.abs(totalPaid - bookingData.totalAmount) > 0.01) {
        return res
          .status(400)
          .json({ message: "Cash + UPI must equal total amount" });
      }

      // More tolerant snacks validation - allow small differences and handle zero case
      const snacksAmount = bookingData.snacksAmount || 0;
      const snacksDiff = Math.abs(snacksPaid - snacksAmount);

      // Only validate if there's actually a meaningful snacks amount
      if (snacksAmount > 0 && snacksDiff > 0.01) {
        return res.status(400).json({
          message: `Snacks cash + UPI must equal snacks amount (${snacksPaid.toFixed(2)} ≠ ${snacksAmount.toFixed(2)})`,
          details: {
            snacksCash: bookingData.snacksCash || 0,
            snacksUpi: bookingData.snacksUpi || 0,
            snacksTotal: snacksPaid,
            expectedSnacksAmount: snacksAmount,
            difference: snacksDiff,
          },
        });
      }

      // Always ensure the user exists in the database before creating a booking
      console.log("Ensuring user exists in database:", userId);

      // Create or update the user using storage API instead of direct SQL
      try {
        // Check if user already exists
        let existingUser = await storage.getUser(userId);

        if (!existingUser) {
          // Create the user if they don't exist
          await storage.upsertUser({
            id: userId,
            email: req.user.claims.email || "admin@rosae.com",
            firstName:
              req.user.claims.first_name ||
              req.user.claims.firstName ||
              "Admin",
            lastName:
              req.user.claims.last_name || req.user.claims.lastName || "User",
            profileImageUrl:
              req.user.claims.profile_image_url ||
              req.user.claims.profileImageUrl ||
              null,
            role: "admin",
          });
          console.log("User created successfully via storage API");
        } else {
          console.log("User already exists in database");
        }
      } catch (dbError) {
        console.error("Error creating user in database:", dbError);
        return res
          .status(500)
          .json({ message: "Failed to create booking - user account issue" });
      }

      // Use the session user ID as the creator
      let creatorId = userId;

      // Double-check that the user exists now
      const existingUser = await storage.getUser(userId);
      if (!existingUser) {
        // If user still doesn't exist, check if there's any admin user we can use
        const adminUsers = await storage.getAllUsers();
        const adminUser = adminUsers.find((user) => user.role === "admin");

        if (adminUser) {
          creatorId = adminUser.id;
          console.log("Using existing admin user as creator:", creatorId);
        } else {
          // Create a default admin user as a fallback
          const defaultAdmin = {
            id: "admin-001",
            email: "admin@rosae.com",
            firstName: "Admin",
            lastName: "User",
            profileImageUrl: null,
            role: "admin",
          };

          const createdAdmin = await storage.upsertUser(defaultAdmin);
          creatorId = createdAdmin.id;
          console.log("Created default admin user as creator:", creatorId);
        }
      }

      // Include phone number in booking data with repeat count
      const booking = await storage.createBooking({
        ...bookingDataWithRepeat,
        createdBy: creatorId,
      } as any);

      // Sync cash transactions
      try {
        await syncBookingCashTransaction(
          booking.id,
          userId,
          booking.cashAmount,
          "booking_payment",
          userId
        );

        await syncBookingCashTransaction(
          booking.id,
          userId,
          booking.snacksCash,
          "snacks",
          userId
        );
      } catch (err) {
        console.error("Failed to sync cash transaction for new booking:", err);
      }

      // Calendar event creation disabled for production deployment

      await storage.logActivity(
        creatorId,
        "CREATE",
        "BOOKING",
        booking.id,
        `Created booking for ${bookingData.theatreName}`,
      );

      res.json(booking);
    } catch (error: any) {
      console.error("Error creating booking:", error);
      if (error.name === "ZodError") {
        const details = error.errors
          ?.map((e: any) => `${e.path.join(".")}: ${e.message}`)
          .join(", ");
        return res
          .status(400)
          .json({
            message: "Validation failed",
            details,
            errors: error.errors,
          });
      }
      res
        .status(500)
        .json({ message: "Failed to create booking", details: error?.message });
    }
  });

  // Upsert booking endpoint for CSV imports
  app.post("/api/bookings/upsert", isAuthenticated, async (req: any, res) => {
    try {
      console.log("Upsert booking request:", req.body);
      const userId = req.user.claims.sub;
      const raw = req.body || {};

      // Pre-normalize incoming payload (same as regular POST)
      const str = (v: any) => (v === null || v === undefined ? "" : String(v));
      const trim = (v: any) => str(v).trim();
      const isEmptyLike = (v: any) => {
        const s = trim(v).toLowerCase();
        return (
          s === "" ||
          s === "n/a" ||
          s === "na" ||
          s === "null" ||
          s === "undefined" ||
          s === "-" ||
          s === "--"
        );
      };
      const toNum = (v: any) => {
        const n = Number(str(v).replace(/[^0-9.\-]/g, ""));
        return isNaN(n) ? 0 : n;
      };
      const normalizeDate = (v: any) => {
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

      const pre: any = {
        ...raw,
      };

      // Fix customer name issue - only set to 'Walk-in' if truly empty
      const hasValidName = !isEmptyLike(pre.customerName);
      if (!hasValidName) {
        pre.customerName = "Walk-in";
      }

      // Normalize date
      if (pre.bookingDate) pre.bookingDate = normalizeDate(pre.bookingDate);

      // Normalize and validate phone number
      if (pre.phoneNumber) {
        let phoneNumber = String(pre.phoneNumber).trim();
        let isValidPhone = true;

        // Remove +91 prefix
        if (phoneNumber.startsWith("+91")) {
          phoneNumber = phoneNumber.substring(3).trim();
        }
        // Remove leading 0
        if (phoneNumber.startsWith("0")) {
          phoneNumber = phoneNumber.substring(1);
        }
        // Remove spaces and special characters
        phoneNumber = phoneNumber.replace(/[\s\-\(\)\.]/g, "");

        // Validate the cleaned phone number
        if (!/^\d{10}$/.test(phoneNumber)) {
          isValidPhone = false;
          phoneNumber = "";
        }

        pre.phoneNumber = phoneNumber || null;

        // If phone number is invalid, return error
        if (String(pre.phoneNumber).trim() && !isValidPhone) {
          let errorMessage =
            "Phone numbers must be exactly 10 digits after removing spaces and special characters";
          if (phoneNumber.length < 10) {
            errorMessage =
              "that particular booking has uneven phonennumber pls chek that";
          }
          return res.status(400).json({
            message: "Invalid phone number format in CSV import",
            details: errorMessage,
            suggestion: "Please check the phone number column in your CSV file",
          });
        }
      }

      // Coerce numeric fields
      if (pre.guests !== undefined) pre.guests = toNum(pre.guests);
      if (pre.totalAmount !== undefined)
        pre.totalAmount = toNum(pre.totalAmount);
      if (pre.cashAmount !== undefined) pre.cashAmount = toNum(pre.cashAmount);
      if (pre.upiAmount !== undefined) pre.upiAmount = toNum(pre.upiAmount);
      if (pre.snacksAmount !== undefined)
        pre.snacksAmount = toNum(pre.snacksAmount);
      if (pre.snacksCash !== undefined) pre.snacksCash = toNum(pre.snacksCash);
      if (pre.snacksUpi !== undefined) pre.snacksUpi = toNum(pre.snacksUpi);

      // If total is missing but parts are present, set total
      if (
        (!pre.totalAmount || pre.totalAmount === 0) &&
        (pre.cashAmount || pre.upiAmount)
      ) {
        pre.totalAmount = toNum(pre.cashAmount) + toNum(pre.upiAmount);
      }

      const bookingData = insertBookingSchema.parse(pre);
      console.log("Parsed booking data for upsert:", bookingData);

      // Calculate repeat customer count if phone number is provided
      let repeatCount = 0;
      if (bookingData.phoneNumber) {
        try {
          const existingBookings = await storage.getBookingsByPhoneNumber(
            bookingData.phoneNumber,
          );
          // For upsert, we need to exclude the current booking if updating
          const existing = await storage.getBookingByPhoneDateAndSlot(
            bookingData.phoneNumber,
            bookingData.bookingDate,
            bookingData.timeSlot,
          );
          repeatCount = existing
            ? existingBookings.length - 1
            : existingBookings.length;
        } catch (error) {
          console.warn("Error counting repeat bookings:", error);
        }
      }

      // Add repeat count to booking data
      const bookingDataWithRepeat = {
        ...bookingData,
        repeatCount,
      };

      // Validate that cash + UPI equals total amount
      const totalPaid = bookingData.cashAmount + bookingData.upiAmount;
      const snacksPaid =
        (bookingData.snacksCash || 0) + (bookingData.snacksUpi || 0);

      if (Math.abs(totalPaid - bookingData.totalAmount) > 0.01) {
        return res
          .status(400)
          .json({ message: "Cash + UPI must equal total amount" });
      }

      // More tolerant snacks validation - allow small differences and handle zero case
      const snacksAmount = bookingData.snacksAmount || 0;
      const snacksDiff = Math.abs(snacksPaid - snacksAmount);

      // Only validate if there's actually a meaningful snacks amount
      if (snacksAmount > 0 && snacksDiff > 0.01) {
        return res.status(400).json({
          message: `Snacks cash + UPI must equal snacks amount (${snacksPaid.toFixed(2)} ≠ ${snacksAmount.toFixed(2)})`,
          details: {
            snacksCash: bookingData.snacksCash || 0,
            snacksUpi: bookingData.snacksUpi || 0,
            snacksTotal: snacksPaid,
            expectedSnacksAmount: snacksAmount,
            difference: snacksDiff,
          },
        });
      }

      // Ensure user exists in database
      let creatorId = userId;
      try {
        let existingUser = await storage.getUser(userId);
        if (!existingUser) {
          await storage.upsertUser({
            id: userId,
            email: req.user.claims.email || "admin@rosae.com",
            firstName:
              req.user.claims.first_name ||
              req.user.claims.firstName ||
              "Admin",
            lastName:
              req.user.claims.last_name || req.user.claims.lastName || "User",
            profileImageUrl:
              req.user.claims.profile_image_url ||
              req.user.claims.profileImageUrl ||
              null,
            role: "admin",
          });
        }
      } catch (dbError) {
        console.error("Error ensuring user exists:", dbError);
        // Try to find any admin user as fallback
        const adminUsers = await storage.getAllUsers();
        const adminUser = adminUsers.find((user: any) => user.role === "admin");
        if (adminUser) {
          creatorId = adminUser.id;
        }
      }

      // Use upsert function from storage
      const result = await storage.upsertBooking({
        ...bookingDataWithRepeat,
        createdBy: creatorId,
      });

      // Log activity
      const action = result.action === "updated" ? "UPDATE" : "CREATE";
      const description =
        result.action === "updated"
          ? `Updated booking for ${bookingData.theatreName}`
          : `Created booking for ${bookingData.theatreName}`;

      await storage.logActivity(
        creatorId,
        action,
        "BOOKING",
        result.booking.id,
        description,
      );

      res.json(result);
    } catch (error: any) {
      console.error("Error upserting booking:", error);
      if (error.name === "ZodError") {
        const details = error.errors
          ?.map((e: any) => `${e.path.join(".")}: ${e.message}`)
          .join(", ");
        return res
          .status(400)
          .json({
            message: "Validation failed",
            details,
            errors: error.errors,
          });
      }
      res
        .status(500)
        .json({ message: "Failed to upsert booking", details: error?.message });
    }
  });

  app.get("/api/bookings", isAuthenticated, async (req: any, res) => {
    try {
      const page = req.query.page ? parseInt(req.query.page as string) : 1;
      const pageSize = req.query.pageSize
        ? parseInt(req.query.pageSize as string)
        : 10;

      // Extract filter parameters
      const filters = {
        dateFilter: req.query.dateFilter as string | undefined,
        phoneFilter: req.query.phoneFilter as string | undefined,
        bookingDateFilter: req.query.bookingDateFilter as string | undefined,
        repeatCountFilter: req.query.repeatCountFilter as string | undefined,
        timeSlotFilter: req.query.timeSlotFilter as string | undefined,
      };

      const result = await storage.getAllBookings(page, pageSize, filters);
      res.json(result);
    } catch (error) {
      console.error("Error fetching bookings:", error);
      res.status(500).json({ message: "Failed to fetch bookings" });
    }
  });

  app.get("/api/bookings/date-range", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      if (!startDate || !endDate) {
        return res
          .status(400)
          .json({ message: "Start date and end date are required" });
      }

      const bookings = await storage.getBookingsByDateRange(
        startDate as string,
        endDate as string,
      );
      res.json(bookings);
    } catch (error) {
      console.error("Error fetching bookings by date range:", error);
      res.status(500).json({ message: "Failed to fetch bookings" });
    }
  });

  // Search bookings by phone number (must come before /:id route)
  app.get("/api/bookings/search", isAuthenticated, async (req, res) => {
    try {
      const { phone } = req.query;
      if (!phone) {
        return res.status(400).json({ message: "Phone number is required" });
      }

      const bookings = await storage.getBookingsByPhoneNumber(phone as string);
      if (bookings.length === 0) {
        return res
          .status(404)
          .json({ message: "No bookings found for this phone number" });
      }
      res.json(bookings);
    } catch (error) {
      console.error("Error searching bookings by phone:", error);
      res.status(500).json({ message: "Failed to search bookings" });
    }
  });

  // Get single booking by ID
  app.get("/api/bookings/:id", isAuthenticated, async (req, res) => {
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

  // Delete booking by ID
  app.delete("/api/bookings/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params as any;
      const booking = await storage.getBookingById(id);
      if (!booking) return res.status(404).json({ message: "Booking not found" });

      await storage.deleteBooking(id);

      try {
        await storage.logActivity(
          req.user.claims.sub,
          "DELETE",
          "BOOKING",
          id,
          `Deleted booking ${booking.bookingDate} ${booking.timeSlot} at ${booking.theatreName}`,
        );
      } catch { }

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting booking:", error);
      res.status(500).json({ message: "Failed to delete booking" });
    }
  });

  // Expense routes
  app.post("/api/expenses", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      // Debug: log payload to verify paidCash/paidUpi values
      console.log("/api/expenses payload:", JSON.stringify(req.body));
      const expenseData = insertExpenseSchema.parse(req.body);

      const expense = await storage.createExpense({
        ...expenseData,
        createdBy: userId,
      } as any);

      // Debug: log created row
      console.log("/api/expenses created:", JSON.stringify(expense));

      await storage.logActivity(
        userId,
        "CREATE",
        "EXPENSE",
        expense.id,
        `Created expense: ${expenseData.description} by ${expenseData.creatorName || "Unknown"}`,
      );

      res.json(expense);
    } catch (error) {
      console.error("Error creating expense:", error);
      res.status(500).json({ message: "Failed to create expense" });
    }
  });

  // Ad spend routes
  app.post("/api/ad-spends", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { insertAdSpendSchema } = await import("@shared/schema");

      // Debug logging
      console.log("Received ad spend data:", JSON.stringify(req.body, null, 2));

      // Validate the request body
      const data = insertAdSpendSchema.parse(req.body);

      const created = await storage.createAdSpend({
        ...data,
        createdBy: userId,
      });
      await storage.logActivity(
        userId,
        "CREATE",
        "AD_SPEND",
        created.id,
        `Created ad spend: ${data.campaignName}`,
      );
      res.json(created);
    } catch (error: any) {
      console.error("Error creating ad spend:", error);

      // Handle validation errors specifically
      if (error.name === "ZodError") {
        const validationErrors = error.errors
          .map((err: any) => `${err.path.join(".")}: ${err.message}`)
          .join(", ");
        return res.status(400).json({
          message: "Validation failed",
          details: validationErrors,
          errors: error.errors,
        });
      }

      // Handle database constraint errors
      if (error.message && error.message.includes("UNIQUE constraint")) {
        return res.status(409).json({
          message: "A record with this data already exists",
        });
      }

      // Handle foreign key constraint errors
      if (error.message && error.message.includes("FOREIGN KEY constraint")) {
        return res.status(400).json({
          message: "Invalid user reference",
        });
      }

      // Generic error
      res.status(500).json({
        message: "Failed to create ad spend",
        details: error.message || "Unknown error occurred",
      });
    }
  });

  app.get("/api/ad-spends", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, campaignName, platform, maxCpl } =
        req.query as any;
      const rows = await storage.getAdSpends({
        startDate,
        endDate,
        campaignName,
        platform,
        maxCpl: typeof maxCpl !== "undefined" ? Number(maxCpl) : undefined,
      });
      res.json(rows);
    } catch (error) {
      console.error("Error fetching ad spends:", error);
      res.status(500).json({ message: "Failed to fetch ad spends" });
    }
  });

  app.patch("/api/ad-spends/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params as any;
      const { insertAdSpendSchema } = await import("@shared/schema");

      // Validate the request body
      const data = insertAdSpendSchema.parse(req.body);

      const updated = await storage.updateAdSpend(id, data);
      res.json(updated);
    } catch (error: any) {
      console.error("Error updating ad spend:", error);

      // Handle validation errors specifically
      if (error.name === "ZodError") {
        const validationErrors = error.errors
          .map((err: any) => `${err.path.join(".")}: ${err.message}`)
          .join(", ");
        return res.status(400).json({
          message: "Validation failed",
          details: validationErrors,
          errors: error.errors,
        });
      }

      // Handle not found errors
      if (error.message && error.message.includes("not found")) {
        return res.status(404).json({
          message: "Ad spend record not found",
        });
      }

      // Generic error
      res.status(500).json({
        message: "Failed to update ad spend",
        details: error.message || "Unknown error occurred",
      });
    }
  });

  app.delete("/api/ad-spends/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params as any;
      await storage.deleteAdSpend(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting ad spend:", error);
      res.status(500).json({ message: "Failed to delete ad spend" });
    }
  });

  // Daily Income routes
  app.get("/api/daily-income", isAuthenticated, async (req: any, res) => {
    try {
      const { startDate, endDate, paymentType } = req.query;
      const filters = {
        startDate: startDate as string,
        endDate: endDate as string,
        paymentType: paymentType as string,
      };

      const dailyIncomes = await storage.getDailyIncomes(filters);
      res.json(dailyIncomes);
    } catch (error) {
      console.error("Error fetching daily incomes:", error);
      res.status(500).json({ message: "Failed to fetch daily incomes" });
    }
  });

  app.post("/api/daily-income", isAuthenticated, async (req: any, res) => {
    try {
      const { insertDailyIncomeSchema } = await import("@shared/schema");
      const userId = req.user.claims.sub;

      const data = insertDailyIncomeSchema.parse(req.body);
      const dailyIncomeData = {
        ...data,
        createdBy: userId,
      };

      const result = await storage.createDailyIncome(dailyIncomeData);
      res.json(result);
    } catch (error) {
      console.error("Error creating daily income:", error);
      res.status(500).json({ message: "Failed to create daily income" });
    }
  });

  app.put("/api/daily-income/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { insertDailyIncomeSchema } = await import("@shared/schema");
      const { id } = req.params;

      const data = insertDailyIncomeSchema.parse(req.body);
      const result = await storage.updateDailyIncome(id, data);

      if (!result) {
        return res
          .status(404)
          .json({ message: "Daily income record not found" });
      }

      res.json(result);
    } catch (error) {
      console.error("Error updating daily income:", error);
      res.status(500).json({ message: "Failed to update daily income" });
    }
  });

  app.delete("/api/daily-income/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const result = await storage.deleteDailyIncome(id);

      if (!result) {
        return res
          .status(404)
          .json({ message: "Daily income record not found" });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting daily income:", error);
      res.status(500).json({ message: "Failed to delete daily income" });
    }
  });

  // Sync daily income from bookings within a date range
  app.post("/api/daily-income/sync", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { startDate, endDate, mode } = req.body || {};
      const results = await storage.syncDailyIncomeFromBookings(
        { startDate, endDate, mode },
        userId,
      );
      res.json({ success: true, records: results });
    } catch (error) {
      console.error("Error syncing daily income:", error);
      res.status(500).json({ message: "Failed to sync daily income" });
    }
  });

  app.get("/api/expenses", isAuthenticated, async (req: any, res) => {
    try {
      const { limit } = req.query;
      const expenses = await storage.getAllExpenses(
        limit ? parseInt(limit as string) : undefined,
      );
      res.json(expenses);
    } catch (error) {
      console.error("Error fetching expenses:", error);
      res.status(500).json({ message: "Failed to fetch expenses" });
    }
  });

  // Lead Infos
  app.post("/api/lead-infos", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const payload = insertLeadInfoSchema.parse(req.body);
      const created = await storage.createLeadInfo({
        ...payload,
        createdBy: userId,
      });
      res.json(created);
    } catch (error) {
      console.error("Error creating lead info:", error);
      res.status(500).json({ message: "Failed to create lead info" });
    }
  });

  app.get("/api/lead-infos", isAuthenticated, async (req: any, res) => {
    try {
      const { startDate, endDate, source } = req.query as any;
      const rows = await storage.listLeadInfos({ startDate, endDate, source });
      res.json(rows);
    } catch (error) {
      console.error("Error listing lead infos:", error);
      res.status(500).json({ message: "Failed to fetch lead infos" });
    }
  });

  app.get("/api/lead-infos/stats", isAuthenticated, async (req: any, res) => {
    try {
      const { startDate, endDate } = req.query as any;
      const stats = await storage.getLeadStats({ startDate, endDate });
      res.json(stats);
    } catch (error) {
      console.error("Error fetching lead stats:", error);
      res.status(500).json({ message: "Failed to fetch lead stats" });
    }
  });

  app.get("/api/lead-infos/export", isAuthenticated, async (req: any, res) => {
    try {
      const { startDate, endDate, source } = req.query as any;
      const csv = await storage.exportLeadInfosCSV({
        startDate,
        endDate,
        source,
      });
      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="lead_infos.csv"',
      );
      res.send(csv);
    } catch (error) {
      console.error("Error exporting lead infos:", error);
      res.status(500).json({ message: "Failed to export lead infos" });
    }
  });

  app.post(
    "/api/lead-infos/notify-missing-yesterday",
    isAuthenticated,
    async (req: any, res) => {
      try {
        // Compute yesterday in YYYY-MM-DD
        const d = new Date();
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
    },
  );

  // Revenue Goals API
  app.post("/api/revenue/goal", isAuthenticated, async (req: any, res) => {
    try {
      const sessionUser = req.user;

      // Get user role from database (consistent with auth status endpoint)
      let dbUser = null;
      if (sessionUser.claims.sub) {
        dbUser = await storage.getUser(sessionUser.claims.sub);
      }
      if (!dbUser && sessionUser.claims.email) {
        dbUser = await storage.getUserByEmail(sessionUser.claims.email);
      }

      const userRole =
        dbUser?.role ||
        (sessionUser.claims.email === "admin@rosae.com" ||
          sessionUser.claims.email === "rosaeleisure@gmail.com"
          ? "admin"
          : "employee");

      if (userRole !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      const userId = sessionUser.claims.sub;
      const result = await storage.setMonthlyGoal({
        ...req.body,
        createdBy: userId,
      });
      res.json(result);
    } catch (error) {
      console.error("Error setting monthly goal:", error);
      res.status(500).json({ message: "Failed to set monthly goal" });
    }
  });

  app.get("/api/revenue/progress", isAuthenticated, async (req: any, res) => {
    try {
      const { month } = req.query;
      if (!month) {
        return res
          .status(400)
          .json({ message: "Month parameter required (YYYY-MM format)" });
      }

      const progress = await storage.getRevenueProgress(month as string);
      res.json(progress);
    } catch (error) {
      console.error("Error getting revenue progress:", error);
      res.status(500).json({ message: "Failed to get revenue progress" });
    }
  });

  app.post(
    "/api/notifications/check-revenue",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const user = req.user;
        if (user.claims.role !== "admin") {
          return res.status(403).json({ message: "Admin access required" });
        }

        const { month } = req.body;
        if (!month) {
          return res
            .status(400)
            .json({ message: "Month parameter required (YYYY-MM format)" });
        }

        const result = await storage.checkAndCreateRevenueNotifications(month);
        res.json(result);
      } catch (error) {
        console.error("Error checking revenue notifications:", error);
        res
          .status(500)
          .json({ message: "Failed to check revenue notifications" });
      }
    },
  );

  app.post(
    "/api/notifications/check-cancellations",
    isAuthenticated,
    async (req: any, res) => {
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
    },
  );

  // Mark notification as read
  app.post(
    "/api/notifications/:id/read",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const { id } = req.params;
        const userId = req.user.claims.sub;

        const result = await storage.markNotificationAsRead(id, userId);
        res.json(result);
      } catch (error) {
        console.error("Error marking notification as read:", error);
        res
          .status(500)
          .json({ message: "Failed to mark notification as read" });
      }
    },
  );

  // Export expenses as CSV (optional category filter)
  app.get("/api/expenses/export", isAuthenticated, async (req: any, res) => {
    try {
      const category = (req.query.category as string) || "";
      const rows = category
        ? await storage.getExpensesByCategory(category)
        : await storage.getAllExpenses();

      // CSV helpers
      const q = (v: any) => `"${(v ?? "").toString().replace(/"/g, '""')}"`;
      const getPaidViaLabel = (r: any) => {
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
        "Amount",
      ];

      const lines = rows.map((r: any) =>
        [
          q(r.expenseDate),
          q(r.category),
          q(r.description || ""),
          q(r.creatorName || ""),
          q(getPaidViaLabel(r)),
          q(r.paidCash ?? ""),
          q(r.paidUpi ?? ""),
          q(r.amount),
        ].join(","),
      );

      const csv = [header.join(","), ...lines].join("\n");
      const filename = `expenses${category ? "_" + category : ""}.csv`;
      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${filename}"`,
      );
      res.send(csv);
    } catch (error) {
      console.error("Error exporting expenses:", error);
      res.status(500).json({ message: "Failed to export expenses" });
    }
  });

  // Analytics routes
  app.get("/api/analytics/daily-revenue", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, days: daysStr } = req.query as any;
      let dailyRevenue;
      if (startDate || endDate) {
        dailyRevenue = await storage.getDailyRevenue({ startDate, endDate });
      } else {
        const days = daysStr ? parseInt(daysStr as string, 10) : 7;
        dailyRevenue = await storage.getDailyRevenue(days);
      }
      res.json(dailyRevenue);
    } catch (error) {
      console.error("Error fetching daily revenue:", error);
      res.status(500).json({ error: "Failed to fetch daily revenue data" });
    }
  });

  app.get(
    "/api/analytics/payment-methods",
    isAuthenticated,
    async (req, res) => {
      try {
        const { startDate, endDate } = req.query as any;
        const paymentMethods = await storage.getPaymentMethodBreakdown({
          startDate,
          endDate,
        });
        res.json(paymentMethods);
      } catch (error) {
        console.error("Error fetching payment methods breakdown:", error);
        res.status(500).json({ error: "Failed to fetch payment methods data" });
      }
    },
  );

  app.get("/api/analytics/time-slots", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate } = req.query as any;
      const timeSlots = await storage.getTimeSlotPerformance({
        startDate,
        endDate,
      });
      res.json(timeSlots);
    } catch (error) {
      console.error("Error fetching time slot performance:", error);
      res.status(500).json({ error: "Failed to fetch time slot data" });
    }
  });

  // Leave management routes
  app.post(
    "/api/leave-applications",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const leaveData = insertLeaveApplicationSchema.parse(req.body);

        const leave = await storage.createLeaveApplication({
          ...leaveData,
          userId,
        });

        // Adjust leave balance on create (simple duration in days)
        try {
          const start = new Date(leaveData.startDate);
          const end = new Date(leaveData.endDate);
          const days = Math.max(
            1,
            Math.ceil(
              (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24),
            ) + 1,
          );
          const year = start.getFullYear();
          await storage.adjustLeaveUsed(
            userId,
            leaveData.leaveType,
            year,
            days,
          );
        } catch (e) {
          console.warn("Could not adjust leave balance:", e);
        }

        await storage.logActivity(
          userId,
          "CREATE",
          "LEAVE_APPLICATION",
          leave.id,
          `Applied for ${leaveData.leaveType} from ${leaveData.startDate} to ${leaveData.endDate}`,
        );

        // Notify user
        try {
          await storage.createNotification({
            userId,
            title: `Leave request submitted (${leaveData.leaveType})`,
            body: `${leaveData.startDate} → ${leaveData.endDate}`,
            relatedType: "leave_application",
            relatedId: leave.id,
          });
        } catch { }

        res.json(leave);
      } catch (error) {
        console.error("Error creating leave application:", error);
        res.status(500).json({ message: "Failed to create leave application" });
      }
    },
  );

  app.get("/api/leave-applications", isAuthenticated, async (req, res) => {
    try {
      const leaves = await storage.getLeaveApplications();
      res.json(leaves);
    } catch (error) {
      console.error("Error fetching leave applications:", error);
      res.status(500).json({ message: "Failed to fetch leave applications" });
    }
  });

  app.patch(
    "/api/leave-applications/:id/status",
    isAuthenticated,
    async (req: any, res) => {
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
          userId,
        );
        await storage.logActivity(
          userId,
          "UPDATE",
          "LEAVE_APPLICATION",
          id,
          `${status} leave application`,
        );

        // Notify applicant and adjust balance on approval/rejection
        try {
          // Find application to get applicant ID and dates
          const apps = await storage.getLeaveApplications();
          const app = apps.find((a: any) => a.id === id);
          if (app) {
            const title = `Leave ${status}`;
            const body = `${app.startDate} → ${app.endDate}`;
            await storage.createNotification({
              userId: app.userId,
              title,
              body,
              relatedType: "leave_application",
              relatedId: id,
            });
            if (status === "rejected") {
              const start = new Date(app.startDate);
              const end = new Date(app.endDate);
              const days = Math.max(
                1,
                Math.ceil(
                  (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24),
                ) + 1,
              );
              const year = start.getFullYear();
              await storage.adjustLeaveUsed(
                app.userId,
                app.leaveType,
                year,
                -days,
              );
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
    },
  );

  // Leave types
  app.get("/api/leave-types", isAuthenticated, async (req, res) => {
    try {
      const types = await storage.getLeaveTypes();
      res.json(types);
    } catch (error) {
      console.error("Error fetching leave types:", error);
      res.status(500).json({ message: "Failed to fetch leave types" });
    }
  });

  // DELETE endpoint for leave types
  app.delete(
    "/api/leave-types/:code",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const currentUser = req.user;
        if (currentUser.claims.email !== "admin@rosae.com") {
          return res
            .status(403)
            .json({ message: "Only admins can delete leave types" });
        }

        const { code } = req.params;

        // Check if leave type exists and get its ID
        const leaveTypes = await storage.getLeaveTypes();
        const leaveType = leaveTypes.find((lt: any) => lt.code === code);

        if (!leaveType) {
          return res.status(404).json({ message: "Leave type not found" });
        }

        // Delete the leave type
        await storage.deleteLeaveType(leaveType.id);

        res.json({ message: "Leave type deleted successfully" });
      } catch (error) {
        console.error("Error deleting leave type:", error);
        res.status(500).json({ message: "Failed to delete leave type" });
      }
    },
  );

  // Leave balances
  app.get("/api/leave-balances", isAuthenticated, async (req: any, res) => {
    try {
      const year = req.query.year
        ? parseInt(req.query.year as string)
        : undefined;
      const userId = (req.query.userId as string) || req.user.claims.sub;
      const balances = await storage.getLeaveBalancesByUser(userId, year);
      res.json(balances);
    } catch (error) {
      console.error("Error fetching leave balances:", error);
      res.status(500).json({ message: "Failed to fetch leave balances" });
    }
  });

  app.post("/api/config/leave-type", isAuthenticated, async (req: any, res) => {
    try {
      // Allow either the hardcoded admin email or any user with role 'admin'
      const sessionEmail = req.user?.claims?.email;
      let isAdmin = sessionEmail === "admin@rosae.com";
      if (!isAdmin) {
        try {
          const dbUser = await storage.getUser(req.user?.claims?.sub);
          isAdmin = dbUser?.role === "admin";
        } catch { }
      }
      if (!isAdmin) {
        return res
          .status(403)
          .json({ message: "Only admins can manage leave types" });
      }
      const { id, code, name, defaultAnnual, active } = req.body || {};
      const saved = await storage.upsertLeaveType({
        id,
        code,
        name,
        defaultAnnual,
        active,
      });
      res.json(saved);
    } catch (error) {
      console.error("Error upserting leave type:", error);
      res.status(500).json({ message: "Failed to upsert leave type" });
    }
  });

  // Admin: Set per-user leave balance (allocation)
  app.post(
    "/api/admin/leave-balance",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const claims = req.user?.claims || {};
        let isAdmin =
          claims.email === "admin@rosae.com" || claims.role === "admin";
        if (!isAdmin) {
          try {
            const dbUser = await storage.getUser(claims.sub);
            isAdmin = dbUser?.role === "admin";
          } catch { }
        }
        if (!isAdmin) {
          return res
            .status(403)
            .json({ message: "Only admins can set leave balances" });
        }
        const { userId, leaveTypeCode, year, allocated } = req.body || {};
        if (
          !userId ||
          !leaveTypeCode ||
          typeof year !== "number" ||
          typeof allocated !== "number"
        ) {
          return res
            .status(400)
            .json({
              message:
                "userId, leaveTypeCode, year (number), allocated (number) are required",
            });
        }
        const saved = await storage.setLeaveBalance(
          userId,
          leaveTypeCode,
          year,
          allocated,
        );
        res.json(saved);
      } catch (error) {
        console.error("Error setting leave balance:", error);
        res.status(500).json({ message: "Failed to set leave balance" });
      }
    },
  );

  // Notifications
  app.get("/api/notifications", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const list = await storage.listNotifications(userId);
      res.json(list);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.patch(
    "/api/notifications/:id/read",
    isAuthenticated,
    async (req, res) => {
      try {
        const { id } = req.params;
        const { isRead } = req.body as any;
        const updated = await storage.markNotificationRead(
          id,
          Boolean(isRead ?? true),
        );
        res.json(updated);
      } catch (error) {
        console.error("Error updating notification:", error);
        res.status(500).json({ message: "Failed to update notification" });
      }
    },
  );

  // Feedback routes
  app.get("/api/feedbacks", isAuthenticated, async (req, res) => {
    try {
      const {
        collected,
        theatreName,
        date,
        timeSlot,
        page = "1",
        pageSize = "20",
      } = req.query as any;
      const result = await storage.listFeedbacks(
        {
          collected:
            typeof collected === "string" ? collected === "true" : undefined,
          theatreName: theatreName || undefined,
          date: date || undefined,
          timeSlot: timeSlot || undefined,
        },
        parseInt(page, 10),
        parseInt(pageSize, 10),
      );
      res.json(result);
    } catch (error) {
      console.error("Error fetching feedbacks:", error);
      res.status(500).json({ message: "Failed to fetch feedbacks" });
    }
  });

  app.get("/api/feedbacks/pending", isAuthenticated, async (req, res) => {
    try {
      const {
        theatreName,
        date,
        timeSlot,
        page = "1",
        pageSize = "20",
      } = req.query as any;
      const result = await storage.listBookingsNeedingFeedback(
        { theatreName, date, timeSlot },
        parseInt(page, 10),
        parseInt(pageSize, 10),
      );
      res.json(result);
    } catch (error) {
      console.error("Error fetching bookings needing feedback:", error);
      res.status(500).json({ message: "Failed to fetch pending feedbacks" });
    }
  });

  app.post("/api/feedbacks", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { bookingId, collected, reason } = req.body;
      if (!bookingId || typeof collected !== "boolean")
        return res
          .status(400)
          .json({ message: "bookingId and collected are required" });

      // Load booking to denormalize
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
        createdBy: userId,
      });

      if (!collected) {
        // Auto-create follow-up when set to No
        await storage.createFollowUpForFeedback({
          bookingId,
          customerName: booking?.customerName || null,
          phoneNumber: booking?.phoneNumber || null,
          reason: reason || "Feedback not collected",
          createdBy: userId,
        });
      } else {
        // If flipping to Yes, close all pending follow-ups for this booking
        try {
          await storage.closePendingFollowUpsForBooking(bookingId);
        } catch { }
      }

      res.json(fb);
    } catch (error) {
      console.error("Error upserting feedback:", error);
      res.status(500).json({ message: "Failed to save feedback" });
    }
  });

  // Force-mark latest feedback collected for a booking and return updated row
  app.post(
    "/api/feedbacks/mark-collected",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const { bookingId } = req.body || {};
        if (!bookingId)
          return res.status(400).json({ message: "bookingId is required" });

        const latest = await storage.getLatestFeedbackForBooking(bookingId);
        if (latest) {
          const updated = await storage.upsertFeedback({
            id: latest.id,
            bookingId,
            collected: true,
            reason: null,
          });
          // Also close pending follow-ups for this booking
          try {
            await storage.closePendingFollowUpsForBooking(bookingId);
          } catch { }
          return res.json(updated);
        }

        // If no feedback exists yet, create a collected one using booking denorm
        const booking = await storage.getBookingById(bookingId);
        const created = await storage.upsertFeedback({
          bookingId,
          bookingDate: booking?.bookingDate || null,
          timeSlot: booking?.timeSlot || null,
          theatreName: booking?.theatreName || null,
          customerName: booking?.customerName || null,
          phoneNumber: booking?.phoneNumber || null,
          collected: true,
          reason: null,
        });
        try {
          await storage.closePendingFollowUpsForBooking(bookingId);
        } catch { }
        res.json(created);
      } catch (error) {
        console.error("Error marking feedback collected:", error);
        res.status(500).json({ message: "Failed to mark collected" });
      }
    },
  );

  app.get("/api/feedbacks/export", isAuthenticated, async (req, res) => {
    try {
      const { collected, theatreName, date, timeSlot } = req.query as any;
      const csv = await storage.exportFeedbacksCSV({
        collected:
          typeof collected === "string" ? collected === "true" : undefined,
        theatreName: theatreName || undefined,
        date: date || undefined,
        timeSlot: timeSlot || undefined,
      });
      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="feedbacks.csv"',
      );
      res.send(csv);
    } catch (error) {
      console.error("Error exporting feedbacks:", error);
      res.status(500).json({ message: "Failed to export feedbacks" });
    }
  });

  // Follow-ups routes (for feedback follow-ups)
  app.get("/api/follow-ups", isAuthenticated, async (req, res) => {
    try {
      const { type, status } = req.query as any;
      const rows = await storage.listFollowUps({
        type: type || undefined,
        status: status || undefined,
      });
      res.json({ rows });
    } catch (error) {
      console.error("Error fetching follow-ups:", error);
      res.status(500).json({ message: "Failed to fetch follow-ups" });
    }
  });

  app.post("/api/follow-ups", isAuthenticated, async (req: any, res) => {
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
        type: body.type || undefined,
        createdBy: userId,
      });
      res.status(201).json(created);
    } catch (error) {
      console.error("Error creating follow-up:", error);
      res.status(500).json({ message: "Failed to create follow-up" });
    }
  });

  app.patch("/api/follow-ups/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params as any;
      const { status } = req.body as any;
      if (status === "completed") {
        const updated = await storage.markFollowUpCompleted(id);
        let latestFeedback = null as any;
        try {
          if ((updated as any)?.bookingId) {
            latestFeedback = await storage.getLatestFeedbackForBooking(
              (updated as any).bookingId,
            );
          }
        } catch { }
        // Return the updated follow-up and the latest feedback state for immediate UI sync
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

  app.delete("/api/follow-ups/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params as any;
      await storage.deleteFollowUp(id);
      res.json({ ok: true });
    } catch (error) {
      console.error("Error deleting follow-up:", error);
      res.status(500).json({ message: "Failed to delete follow-up" });
    }
  });

  // Lead Info routes
  app.get("/api/lead-infos", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, source } = req.query as any;
      const rows = await storage.listLeadInfos({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        source: source || undefined,
      });
      res.json(rows);
    } catch (error) {
      console.error("Error fetching lead infos:", error);
      res.status(500).json({ message: "Failed to fetch lead infos" });
    }
  });

  app.post("/api/lead-infos", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const body = req.body || {};
      // Basic normalization
      const payload = {
        date: String(body.date),
        shift: String(body.shift),
        source: String(body.source),
        totalLeads: Number(body.totalLeads || 0),
        goodLeads: Number(body.goodLeads || 0),
        badLeads: Number(body.badLeads || 0),
        callsMade: Number(body.callsMade || 0),
        description: body.description ? String(body.description) : null,
        createdBy: userId,
      } as any;
      const saved = await storage.createLeadInfo(payload);
      res.json(saved);
    } catch (error) {
      console.error("Error creating lead info:", error);
      res.status(500).json({ message: "Failed to save lead info" });
    }
  });

  app.get("/api/lead-infos/export", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, source } = req.query as any;
      const csv = await storage.exportLeadInfosCSV({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        source: source || undefined,
      });
      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="lead_infos.csv"',
      );
      res.send(csv);
    } catch (error) {
      console.error("Error exporting lead infos:", error);
      res.status(500).json({ message: "Failed to export lead infos" });
    }
  });

  // Trigger notifications if a date has no lead info entries
  app.post(
    "/api/lead-infos/notify-missing",
    isAuthenticated,
    async (req, res) => {
      try {
        const date =
          (req.query.date as string) ||
          new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        const result = await storage.createLeadNotificationsIfMissing(date);
        res.json(result);
      } catch (error) {
        console.error("Error notifying missing lead infos:", error);
        res.status(500).json({ message: "Failed to trigger notifications" });
      }
    },
  );

  // Analytics routes
  app.get("/api/analytics/daily-revenue", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, days } = req.query as any;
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

  app.get(
    "/api/analytics/payment-methods",
    isAuthenticated,
    async (req, res) => {
      try {
        const { startDate, endDate } = req.query as any;
        const data = await storage.getPaymentMethodBreakdown({
          startDate,
          endDate,
        });
        res.json(data);
      } catch (error) {
        console.error("Error fetching payment method breakdown:", error);
        res
          .status(500)
          .json({ message: "Failed to fetch payment method breakdown" });
      }
    },
  );

  app.get("/api/analytics/time-slots", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate } = req.query as any;
      const data = await storage.getTimeSlotPerformance({ startDate, endDate });
      res.json(data);
    } catch (error) {
      console.error("Error fetching time slot performance:", error);
      res
        .status(500)
        .json({ message: "Failed to fetch time slot performance" });
    }
  });

  // Customer ticket routes removed as requested

  // Customer ticket routes removed as requested

  // Expense export route - fixed duplicate route

  // Customer ticket routes removed as requested

  // Expense export routes
  app.get("/api/expenses/export", isAuthenticated, async (req, res) => {
    try {
      const { category, startDate, endDate } = req.query;
      let expenses;

      if (category) {
        expenses = await storage.getExpensesByCategory(category as string);
      } else if (startDate && endDate) {
        expenses = await storage.getExpensesByDateRange(
          startDate as string,
          endDate as string,
        );
      } else {
        expenses = await storage.getAllExpenses();
      }

      // Generate CSV format (including creator name)
      const csvHeaders = "Date,Category,Description,Created By,Amount\n";
      const csvData = expenses
        .map(
          (expense: any) =>
            `${expense.expenseDate},${expense.category},"${expense.description}",${expense.creatorName || ""},${expense.amount}`,
        )
        .join("\n");

      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="expenses.csv"',
      );
      res.send(csvHeaders + csvData);
    } catch (error) {
      console.error("Error exporting expenses:", error);
      res.status(500).json({ message: "Failed to export expenses" });
    }
  });

  // Calendar webhook endpoints disabled for production deployment

  // Booking webhook endpoint for automatic booking creation
  app.post("/api/webhooks/booking", async (req, res) => {
    try {
      const bookingData = req.body;

      // Validate the booking data
      if (
        !bookingData.theatreName ||
        !bookingData.timeSlot ||
        !bookingData.guests ||
        !bookingData.totalAmount ||
        !bookingData.cashAmount ||
        !bookingData.upiAmount ||
        !bookingData.bookingDate
      ) {
        return res.status(400).json({
          message: "Missing required booking fields",
          requiredFields: [
            "theatreName",
            "timeSlot",
            "guests",
            "totalAmount",
            "cashAmount",
            "upiAmount",
            "bookingDate",
          ],
        });
      }

      // Normalize and validate phone number
      if (bookingData.phoneNumber) {
        let phoneNumber = String(bookingData.phoneNumber).trim();
        let isValidPhone = true;

        // Remove +91 prefix
        if (phoneNumber.startsWith("+91")) {
          phoneNumber = phoneNumber.substring(3).trim();
        }
        // Remove leading 0
        if (phoneNumber.startsWith("0")) {
          phoneNumber = phoneNumber.substring(1);
        }
        // Remove spaces and special characters
        phoneNumber = phoneNumber.replace(/[\s\-\(\)\.]/g, "");

        // Validate the cleaned phone number
        if (!/^\d{10}$/.test(phoneNumber)) {
          isValidPhone = false;
          let errorMessage = "Phone number must be exactly 10 digits";
          if (phoneNumber.length < 10) {
            errorMessage =
              "that particular booking has uneven phonennumber pls chek that";
          } else if (phoneNumber.length > 10) {
            errorMessage = `Phone number is too long (${phoneNumber.length} digits). Must be exactly 10 digits.`;
          }
          return res.status(400).json({
            message: "Invalid phone number format in webhook",
            details: errorMessage,
            suggestion:
              "Please provide a valid 10-digit phone number (e.g., 9876543210)",
          });
        }

        // Update the booking data with normalized phone number
        bookingData.phoneNumber = phoneNumber;
      } else {
        console.log("No phone number provided in webhook booking");
      }

      // Validate that cash + UPI equals total amount
      const totalPaid = bookingData.cashAmount + bookingData.upiAmount;
      const snacksPaid =
        (bookingData.snacksCash || 0) + (bookingData.snacksUpi || 0);

      if (Math.abs(totalPaid - bookingData.totalAmount) > 0.01) {
        return res
          .status(400)
          .json({ message: "Cash + UPI must equal total amount" });
      }

      // More tolerant snacks validation - allow small differences and handle zero case
      const snacksAmount = bookingData.snacksAmount || 0;
      const snacksDiff = Math.abs(snacksPaid - snacksAmount);

      // Only validate if there's actually a meaningful snacks amount
      if (snacksAmount > 0 && snacksDiff > 0.01) {
        return res.status(400).json({
          message: `Snacks cash + UPI must equal snacks amount (${snacksPaid.toFixed(2)} ≠ ${snacksAmount.toFixed(2)})`,
          details: {
            snacksCash: bookingData.snacksCash || 0,
            snacksUpi: bookingData.snacksUpi || 0,
            snacksTotal: snacksPaid,
            expectedSnacksAmount: snacksAmount,
            difference: snacksDiff,
          },
        });
      }

      // Get an admin user to set as creator for webhook bookings
      let adminUsers = await storage.getAllUsers();
      let adminUser = adminUsers.find((user: any) => user.role === "admin");

      if (!adminUser) {
        // Create a default admin if none exists
        const defaultAdmin = {
          id: "admin-001",
          email: "admin@rosae.com",
          firstName: "Admin",
          lastName: "User",
          profileImageUrl: null,
          role: "admin",
          active: true,
        } as any;
        adminUser = await storage.upsertUser(defaultAdmin);
      }

      const booking = await storage.createBooking({
        ...bookingData,
        createdBy: (adminUser as any).id,
      } as any);

      // Create calendar event
      try {
        // Calendar event creation disabled for production deployment
      } catch (calendarError) {
        console.error(
          "Failed to create calendar event from webhook:",
          calendarError,
        );
        // Don't fail the booking creation if calendar fails
      }

      await storage.logActivity(
        adminUser.id,
        "CREATE",
        "BOOKING",
        booking.id,
        `Created booking via webhook for ${bookingData.theatreName}`,
      );

      res.status(201).json({
        success: true,
        message: "Booking created successfully",
        bookingId: booking.id,
      });
    } catch (error) {
      console.error("Error creating booking via webhook:", error);
      res.status(500).json({ message: "Failed to create booking" });
    }
  });

  // Tickets routes
  app.post("/api/tickets", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      // Accept either bookingId OR (phoneNumber + bookingDate [+ timeSlot])
      const {
        bookingId: bodyBookingId,
        phoneNumber,
        bookingDate,
        timeSlot,
        reason,
        notes,
      } = req.body || {};
      if (!reason)
        return res.status(400).json({ message: "Reason is required" });

      let bookingId = bodyBookingId as string | undefined;
      let resolvedTimeSlot: string | undefined = timeSlot;

      if (!bookingId) {
        if (!phoneNumber || !bookingDate) {
          return res
            .status(400)
            .json({
              message: "Provide bookingId or phoneNumber + bookingDate",
            });
        }
        // If timeSlot is provided, try exact booking lookup
        if (timeSlot) {
          const matched = await storage.getBookingByPhoneDateAndSlot(
            String(phoneNumber),
            String(bookingDate),
            String(timeSlot),
          );
          if (!matched)
            return res
              .status(404)
              .json({ message: "No booking found for given phone/date/slot" });
          bookingId = matched.id;
          resolvedTimeSlot = matched.timeSlot;
        } else {
          // Fallback: find latest booking by phone + date if multiple
          const bookingsForPhone = await storage.getBookingsByPhoneNumber(
            String(phoneNumber),
          );
          const match = bookingsForPhone
            .filter(
              (b) =>
                String(b.bookingDate).trim() === String(bookingDate).trim(),
            )
            .sort(
              (a, b) =>
                new Date(b.createdAt!).getTime() -
                new Date(a.createdAt!).getTime(),
            )[0];
          if (!match)
            return res
              .status(404)
              .json({ message: "No booking found for given phone/date" });
          bookingId = match.id;
          resolvedTimeSlot = match.timeSlot;
        }
      }

      // validate booking exists
      const booking = await storage.getBookingById(bookingId);
      if (!booking)
        return res.status(404).json({ message: "Booking not found" });

      const ticket = await storage.createTicket({
        bookingId,
        reason,
        notes,
        timeSlot: resolvedTimeSlot ?? booking.timeSlot,
        createdBy: userId,
      });
      res.status(201).json(ticket);
    } catch (error) {
      console.error("Create ticket error:", error);
      res.status(500).json({ message: "Failed to create ticket" });
    }
  });

  app.get("/api/tickets", isAuthenticated, async (req, res) => {
    try {
      const {
        page,
        pageSize,
        bookingId,
        phoneNumber,
        reason,
        timeSlot,
        startDate,
        endDate,
      } = req.query as any;

      const result = await storage.getTickets({
        page: page ? Number(page) : 1,
        pageSize: pageSize ? Number(pageSize) : 10,
        bookingId: (bookingId as string) || undefined,
        phoneNumber: (phoneNumber as string) || undefined,
        reason: reason && reason !== "all" ? reason : undefined,
        timeSlot: (timeSlot as string) || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      res.json(result);
    } catch (error) {
      console.error("List tickets error:", error);
      res.status(500).json({ message: "Failed to fetch tickets" });
    }
  });

  app.patch("/api/tickets/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params as any;
      const { reason, notes, status } = req.body || {};
      if (!reason && !notes && !status) {
        return res.status(400).json({ message: "No fields to update" });
      }
      const updated = await storage.updateTicket(id, { reason, notes, status });
      if (!updated)
        return res.status(404).json({ message: "Ticket not found" });
      res.json(updated);
    } catch (error) {
      console.error("Update ticket error:", error);
      res.status(500).json({ message: "Failed to update ticket" });
    }
  });

  app.delete("/api/tickets/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params as any;
      const deleted = await storage.softDeleteTicket(id);
      if (!deleted)
        return res.status(404).json({ message: "Ticket not found" });
      res.json({ success: true });
    } catch (error) {
      console.error("Delete ticket error:", error);
      res.status(500).json({ message: "Failed to delete ticket" });
    }
  });

  // Sales report routes
  app.get("/api/sales-reports", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      if (!startDate || !endDate) {
        return res
          .status(400)
          .json({ message: "Start date and end date are required" });
      }

      const reports = await storage.getSalesReports();
      res.json(reports);
    } catch (error) {
      console.error("Error fetching sales reports:", error);
      res.status(500).json({ message: "Failed to fetch sales reports" });
    }
  });

  app.post(
    "/api/sales-reports/generate",
    isAuthenticated,
    async (req: any, res) => {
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
          `Generated sales report for ${date}`,
        );

        res.json(report);
      } catch (error) {
        console.error("Error generating sales report:", error);
        res.status(500).json({ message: "Failed to generate sales report" });
      }
    },
  );

  // Booking create, edit and delete routes
  app.post("/api/bookings", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const body = req.body || {};
      // Basic validation
      if (
        !body.theatreName ||
        !body.timeSlot ||
        !body.customerName ||
        !body.bookingDate
      ) {
        return res
          .status(400)
          .json({
            message:
              "theatreName, timeSlot, customerName, bookingDate are required",
          });
      }
      // Normalize and validate phone number
      let phoneNumber = String(body.phoneNumber || "").trim();
      let isValidPhone = true;
      let phoneErrorMessage = "";

      if (phoneNumber) {
        // Remove +91 prefix
        if (phoneNumber.startsWith("+91")) {
          phoneNumber = phoneNumber.substring(3).trim();
        }
        // Remove leading 0
        if (phoneNumber.startsWith("0")) {
          phoneNumber = phoneNumber.substring(1);
        }
        // Remove spaces and special characters
        phoneNumber = phoneNumber.replace(/[\s\-\(\)\.]/g, "");

        // Validate the cleaned phone number
        if (!/^\d{10}$/.test(phoneNumber)) {
          isValidPhone = false;
          if (phoneNumber.length < 10) {
            phoneErrorMessage =
              "that particular booking has uneven phonennumber pls chek that";
          } else if (phoneNumber.length > 10) {
            phoneErrorMessage = `Phone number is too long (${phoneNumber.length} digits). Must be exactly 10 digits.`;
          } else {
            phoneErrorMessage =
              "Phone number contains invalid characters. Only digits are allowed.";
          }
          phoneNumber = "";
        }
      }

      // If phone number is invalid, return error
      if (body.phoneNumber && !isValidPhone) {
        return res.status(400).json({
          message: "Invalid phone number format",
          details: phoneErrorMessage,
          suggestion:
            "Please enter a valid 10-digit phone number (e.g., 9876543210)",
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
        createdBy: userId,
      };
      const created = await storage.createBooking(toCreate);

      // Sync cash transactions
      try {
        await syncBookingCashTransaction(
          created.id,
          userId,
          created.cashAmount,
          "booking_payment",
          userId
        );

        await syncBookingCashTransaction(
          created.id,
          userId,
          created.snacksCash,
          "snacks",
          userId
        );
      } catch (err) {
        console.error("Failed to sync cash transaction for new booking:", err);
      }

      // calendar event optional
      try {
        await sendWebhookNotification("create", {
          bookingId: created.id,
          eventData: {
            title: `${created.theatreName} Booking - ${created.guests} guests`,
            description: `Theatre booking for ${created.guests} guests. Total: ₹${created.totalAmount}. Created by: ${userId}`,
            phoneNumber: created.phoneNumber || null,
          },
        });
      } catch { }
      await storage.logActivity(
        userId,
        "CREATE",
        "BOOKING",
        created.id,
        `Created booking ${created.customerName}`,
      );
      res.status(201).json(created);
    } catch (error) {
      console.error("Error creating booking:", error);
      res.status(500).json({ message: "Failed to create booking" });
    }
  });

  app.patch("/api/bookings/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;

      // Normalize and validate phone number if provided
      let phoneNumber = req.body.phoneNumber;
      if (phoneNumber !== undefined) {
        let originalPhone = String(phoneNumber).trim();
        phoneNumber = originalPhone;

        // Remove +91 prefix
        if (phoneNumber.startsWith("+91")) {
          phoneNumber = phoneNumber.substring(3).trim();
        }
        // Remove leading 0
        if (phoneNumber.startsWith("0")) {
          phoneNumber = phoneNumber.substring(1);
        }
        // Remove spaces and special characters
        phoneNumber = phoneNumber.replace(/[\s\-\(\)\.]/g, "");

        // Validate the cleaned phone number
        if (!/^\d{10}$/.test(phoneNumber)) {
          let errorMessage = "Phone number must be exactly 10 digits";
          if (phoneNumber.length < 10) {
            errorMessage =
              "that particular booking has uneven phonennumber pls chek that";
          } else if (phoneNumber.length > 10) {
            errorMessage = `Phone number is too long (${phoneNumber.length} digits). Must be exactly 10 digits.`;
          }
          return res.status(400).json({
            message: "Invalid phone number format",
            details: errorMessage,
            suggestion:
              "Please enter a valid 10-digit phone number (e.g., 9876543210)",
          });
        }
      }

      // Only validate the fields that can be updated
      const updateData = {
        theatreName:
          req.body.theatreName !== undefined
            ? req.body.theatreName
            : undefined,
        timeSlot:
          req.body.timeSlot !== undefined
            ? req.body.timeSlot
            : undefined,
        bookingDate:
          req.body.bookingDate !== undefined
            ? req.body.bookingDate
            : undefined,
        guests: req.body.guests ? Number(req.body.guests) : undefined,
        phoneNumber: phoneNumber,
        totalAmount: req.body.totalAmount
          ? Number(req.body.totalAmount)
          : undefined,
        cashAmount: req.body.cashAmount
          ? Number(req.body.cashAmount)
          : undefined,
        upiAmount: req.body.upiAmount ? Number(req.body.upiAmount) : undefined,
        snacksAmount: req.body.snacksAmount
          ? Number(req.body.snacksAmount)
          : undefined,
        snacksCash: req.body.snacksCash
          ? Number(req.body.snacksCash)
          : undefined,
        snacksUpi: req.body.snacksUpi ? Number(req.body.snacksUpi) : undefined,
        isEighteenPlus:
          req.body.isEighteenPlus !== undefined
            ? req.body.isEighteenPlus
            : undefined,
        visited: req.body.visited !== undefined ? Boolean(req.body.visited) : undefined,
        reasonNotEighteen:
          req.body.reasonNotEighteen !== undefined
            ? req.body.reasonNotEighteen
            : undefined,
        reasonNotVisited:
          req.body.reasonNotVisited !== undefined
            ? req.body.reasonNotVisited
            : undefined,
        customerName:
          req.body.customerName !== undefined
            ? req.body.customerName
            : undefined,
        customerRating:
          req.body.customerRating !== undefined
            ? Number(req.body.customerRating)
            : undefined,
        isLocked:
          req.body.isLocked !== undefined
            ? String(req.body.isLocked) === "true" || req.body.isLocked === true || req.body.isLocked === 1
            : undefined,
      };

      // Debug logging for isLocked issue
      if (req.body.isLocked !== undefined) {
        console.log(`[PATCH /api/bookings/${id}] Received isLocked: ${req.body.isLocked} (${typeof req.body.isLocked}) -> Parsed: ${updateData.isLocked}`);
      }

      // Remove undefined fields
      Object.keys(updateData).forEach((key) => {
        if ((updateData as any)[key] === undefined) {
          delete (updateData as any)[key];
        }
      });

      // If visited is explicitly provided (e.g., when toggling), respect that value
      // Otherwise, if other fields are being updated (editing), set visited to true
      // Editing a booking means the customer has visited, so mark as visited
      const hasOtherFields = Object.keys(updateData).filter(k => k !== 'visited' && k !== 'isLocked').length > 0;
      if (updateData.visited === undefined && hasOtherFields) {
        // Only auto-set visited to true if it's not explicitly provided and we're editing other fields
        updateData.visited = true;
      }

      // Auto-lock the booking if we are editing fields (prevent calendar sync overwrite)
      if (updateData.isLocked === undefined && hasOtherFields) {
        updateData.isLocked = true;
        console.log(`[PATCH /api/bookings/${id}] Auto-locking booking due to field updates`);
      }

      // Ensure visited is a boolean if it's provided
      if (updateData.visited !== undefined) {
        updateData.visited = Boolean(updateData.visited);
      }

      const updatedBooking = await storage.updateBooking(id, updateData);

      // Sync cash transactions
      try {
        await syncBookingCashTransaction(
          updatedBooking.id,
          userId,
          updatedBooking.cashAmount,
          "booking_payment",
          userId
        );

        await syncBookingCashTransaction(
          updatedBooking.id,
          userId,
          updatedBooking.snacksCash,
          "snacks",
          userId
        );
      } catch (err) {
        console.error("Failed to sync cash transaction for updated booking:", err);
      }

      // Log activitye calendar event if it exists
      try {
        const calendarEvent = await storage.getCalendarEventByBookingId(id);
        if (calendarEvent && updatedBooking) {
          const phoneInfo = updatedBooking.phoneNumber
            ? ` Phone: ${updatedBooking.phoneNumber}.`
            : "";
          await storage.updateCalendarEvent(calendarEvent.id, {
            title: `${updatedBooking.theatreName} Booking - ${updatedBooking.guests} guests`,
            description: `Theatre booking for ${updatedBooking.guests} guests. Total: ₹${updatedBooking.totalAmount}.${phoneInfo} Updated by: ${userId}`,
          });

          // Notify external calendar integration about update (include phone)
          try {
            await sendWebhookNotification("update", {
              bookingId: id,
              eventData: {
                title: `${updatedBooking.theatreName} Booking - ${updatedBooking.guests} guests`,
                description: `Theatre booking for ${updatedBooking.guests} guests. Total: ₹${updatedBooking.totalAmount}.${phoneInfo} Updated by: ${userId}`,
                phoneNumber: updatedBooking.phoneNumber || null,
              },
            });
          } catch { }
        }
      } catch (calendarError) {
        console.error("Failed to update calendar event:", calendarError);
      }

      await storage.logActivity(
        userId,
        "UPDATE",
        "BOOKING",
        id,
        `Updated booking details`,
      );

      res.json(updatedBooking);
    } catch (error) {
      console.error("Error updating booking:", error);
      res.status(500).json({ message: "Failed to update booking" });
    }
  });

  app.delete("/api/bookings/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const { reason, comment } = req.body;

      if (!reason) {
        return res
          .status(400)
          .json({ message: "Reason for deletion is required" });
      }

      // Delete calendar event first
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
          phoneNumber:
            (calendarEvent as any)?.description?.match(
              /Phone:\s*(\+?\d+)/,
            )?.[1] || null,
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

  // Endpoint to recalculate all repeat counts
  app.post("/api/bookings/recalculate-repeat-counts", isAuthenticated, async (req: any, res) => {
    try {
      console.log("Recalculating repeat counts for all bookings...");
      const result = await storage.recalculateAllRepeatCounts();
      res.json({
        success: true,
        message: `Successfully recalculated repeat counts for ${result.totalUpdated} bookings`,
        totalUpdated: result.totalUpdated,
        uniquePhones: result.uniquePhones,
      });
    } catch (error) {
      console.error("Error recalculating repeat counts:", error);
      res.status(500).json({ message: "Failed to recalculate repeat counts" });
    }
  });

  // Infrastructure Issues routes
  app.get(
    "/api/infrastructure-issues",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const {
          page = "1",
          pageSize = "10",
          status,
          assignedEmployee,
          search,
        } = req.query as any;
        const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
        const sizeNum = Math.max(1, parseInt(String(pageSize), 10) || 10);
        const offset = (pageNum - 1) * sizeNum;

        const filters: any[] = [];
        if (status)
          filters.push(
            eq(infrastructureIssues.status as any, String(status) as any),
          );
        if (assignedEmployee)
          filters.push(
            eq(infrastructureIssues.assignedEmployee, String(assignedEmployee)),
          );
        if (search) {
          const q = `%${String(search)}%`;
          filters.push(
            or(
              like(infrastructureIssues.title, q),
              like(infrastructureIssues.description, q),
              like(infrastructureIssues.customerDetails, q),
            ) as any,
          );
        }
        const whereClause = filters.length ? and(...filters) : undefined;

        const issues = await (db as any).query.infrastructureIssues.findMany({
          where: whereClause,
          orderBy: [desc(infrastructureIssues.createdAt as any)],
          limit: sizeNum,
          offset,
        });

        const cnt = await db
          .select({ count: sql`COUNT(*)` })
          .from(infrastructureIssues)
          .where(whereClause as any);
        const total = Number((cnt?.[0] as any)?.count || 0);
        return res.json({
          issues,
          pagination: {
            total,
            page: pageNum,
            pageSize: sizeNum,
            totalPages: Math.ceil(total / sizeNum),
          },
        });
      } catch (error) {
        console.error("Error fetching infrastructure issues:", error);
        return res
          .status(500)
          .json({ message: "Failed to fetch infrastructure issues" });
      }
    },
  );

  app.post(
    "/api/infrastructure-issues",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user?.claims?.sub;
        const body = req.body || {};

        const payload: any = {
          id: crypto.randomUUID(),
          title: String(body.title || ""),
          description: body.description ? String(body.description) : null,
          customerDetails: body.customerDetails
            ? String(body.customerDetails)
            : null,
          assignedEmployee: body.assignedEmployee
            ? String(body.assignedEmployee)
            : null,
          expectedCompletionDate: body.expectedCompletionDate
            ? String(body.expectedCompletionDate)
            : null,
          status: body.status ? String(body.status) : "In-progress",
          rootCause: body.rootCause ? String(body.rootCause) : null,
          resolutionSteps: body.resolutionSteps
            ? String(body.resolutionSteps)
            : null,
          createdBy: userId,
        };

        if (!payload.title)
          return res.status(400).json({ message: "Title is required" });

        const saved = (
          await db.insert(infrastructureIssues).values(payload).returning()
        )[0];
        return res.status(201).json(saved);
      } catch (error) {
        console.error("Error creating infrastructure issue:", error);
        return res
          .status(500)
          .json({ message: "Failed to create infrastructure issue" });
      }
    },
  );

  app.patch(
    "/api/infrastructure-issues/:id",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const { id } = req.params as any;
        const body = req.body || {};

        const update: any = {};
        const setIf = (k: string, v: any) => {
          if (typeof v !== "undefined") update[k] = v === "" ? null : v;
        };
        setIf("title", body.title && String(body.title));
        setIf(
          "description",
          typeof body.description !== "undefined"
            ? String(body.description)
            : undefined,
        );
        setIf(
          "customerDetails",
          typeof body.customerDetails !== "undefined"
            ? String(body.customerDetails)
            : undefined,
        );
        setIf(
          "assignedEmployee",
          typeof body.assignedEmployee !== "undefined"
            ? String(body.assignedEmployee)
            : undefined,
        );
        setIf(
          "expectedCompletionDate",
          typeof body.expectedCompletionDate !== "undefined"
            ? String(body.expectedCompletionDate)
            : undefined,
        );
        setIf(
          "status",
          typeof body.status !== "undefined" ? String(body.status) : undefined,
        );
        setIf(
          "rootCause",
          typeof body.rootCause !== "undefined"
            ? String(body.rootCause)
            : undefined,
        );
        setIf(
          "resolutionSteps",
          typeof body.resolutionSteps !== "undefined"
            ? String(body.resolutionSteps)
            : undefined,
        );
        update.updatedAt = sql`(CURRENT_TIMESTAMP)`;

        if (update.status === "Completed") {
          const rc = update.rootCause ?? body.rootCause;
          const rs = update.resolutionSteps ?? body.resolutionSteps;
          if (!rc || !rs) {
            return res
              .status(400)
              .json({
                message:
                  "Root cause and resolution steps are required when marking as Completed",
              });
          }
        }

        const updated = (
          await db
            .update(infrastructureIssues)
            .set(update)
            .where(eq(infrastructureIssues.id, id))
            .returning()
        )[0];
        if (!updated)
          return res.status(404).json({ message: "Issue not found" });
        return res.json(updated);
      } catch (error) {
        console.error("Error updating infrastructure issue:", error);
        return res
          .status(500)
          .json({ message: "Failed to update infrastructure issue" });
      }
    },
  );

  app.delete(
    "/api/infrastructure-issues/:id",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const { id } = req.params as any;
        await db
          .delete(infrastructureIssues)
          .where(eq(infrastructureIssues.id, id));
        return res.json({ ok: true });
      } catch (error) {
        console.error("Error deleting infrastructure issue:", error);
        return res
          .status(500)
          .json({ message: "Failed to delete infrastructure issue" });
      }
    },
  );

  // Comments for infrastructure issues
  app.get(
    "/api/infrastructure-issues/:id/comments",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const { id } = req.params as any;
        const rows = await (
          db as any
        ).query.infrastructureIssueComments.findMany({
          where: eq(infrastructureIssueComments.issueId, id),
          orderBy: [desc(infrastructureIssueComments.createdAt as any)],
        });
        return res.json(rows);
      } catch (error) {
        console.error("Error fetching issue comments:", error);
        return res.status(500).json({ message: "Failed to fetch comments" });
      }
    },
  );

  app.post(
    "/api/infrastructure-issues/:id/comments",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user?.claims?.sub;
        const { id } = req.params as any;
        const { comment } = req.body || {};
        if (!comment || !String(comment).trim())
          return res.status(400).json({ message: "Comment is required" });
        const row = (
          await db
            .insert(infrastructureIssueComments)
            .values({
              id: crypto.randomUUID(),
              issueId: id,
              comment: String(comment).trim(),
              createdBy: userId,
            })
            .returning()
        )[0];
        return res.status(201).json(row);
      } catch (error) {
        console.error("Error creating comment:", error);
        return res.status(500).json({ message: "Failed to add comment" });
      }
    },
  );

  app.delete(
    "/api/infrastructure-issues/comments/:commentId",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const { commentId } = req.params as any;
        await db
          .delete(infrastructureIssueComments)
          .where(eq(infrastructureIssueComments.id, commentId));
        return res.json({ ok: true });
      } catch (error) {
        console.error("Error deleting comment:", error);
        return res.status(500).json({ message: "Failed to delete comment" });
      }
    },
  );

  // Tasks routes
  app.get("/api/tasks", isAuthenticated, async (req: any, res) => {
    try {
      const { status, assignedUsers, search } = req.query as any;

      // For now, fetch all tasks and filter in memory since JSON queries are complex in SQLite
      let taskList = await (db as any).query.tasks.findMany({
        orderBy: [desc(tasks.createdAt as any)],
      });

      // Apply filters in memory
      if (status) {
        taskList = taskList.filter((task: any) => task.status === status);
      }

      if (assignedUsers) {
        taskList = taskList.filter((task: any) => {
          if (!task.assignedUsers) return false;
          try {
            const assigned = JSON.parse(task.assignedUsers);
            return Array.isArray(assigned) && assigned.includes(assignedUsers);
          } catch {
            return false;
          }
        });
      }

      if (search) {
        const q = String(search).toLowerCase();
        taskList = taskList.filter((task: any) => {
          return (
            (task.title && task.title.toLowerCase().includes(q)) ||
            (task.description && task.description.toLowerCase().includes(q))
          );
        });
      }

      return res.json({ tasks: taskList });
    } catch (error) {
      console.error("Error fetching tasks:", error);
      return res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  app.post("/api/tasks", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const body = req.body || {};

      // Handle assignedUsers properly - convert single user ID to JSON array
      let assignedUsers = null;
      if (body.assignedUsers) {
        if (Array.isArray(body.assignedUsers)) {
          assignedUsers = JSON.stringify(body.assignedUsers);
        } else if (
          typeof body.assignedUsers === "string" &&
          body.assignedUsers.trim()
        ) {
          // Single user ID - convert to JSON array
          assignedUsers = JSON.stringify([body.assignedUsers.trim()]);
        }
      }

      const payload: any = {
        title: String(body.title || ""),
        description: body.description ? String(body.description) : null,
        assignedUsers: assignedUsers,
        status: body.status ? String(body.status) : "pending",
        notes: body.notes ? String(body.notes) : null,
        date: String(body.date || ""),
        createdBy: userId,
      };

      if (!payload.title)
        return res.status(400).json({ message: "Title is required" });
      if (!payload.date)
        return res.status(400).json({ message: "Date is required" });

      const saved = (await db.insert(tasks).values(payload).returning())[0];
      return res.status(201).json(saved);
    } catch (error) {
      console.error("Error creating task:", error);
      return res.status(500).json({ message: "Failed to create task" });
    }
  });

  app.patch("/api/tasks/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params as any;
      const body = req.body || {};

      const update: any = {};
      const setIf = (k: string, v: any) => {
        if (typeof v !== "undefined") update[k] = v === "" ? null : v;
      };

      // Handle assignedUsers properly - convert single user ID to JSON array
      if (typeof body.assignedUsers !== "undefined") {
        if (Array.isArray(body.assignedUsers)) {
          update.assignedUsers = JSON.stringify(body.assignedUsers);
        } else if (
          typeof body.assignedUsers === "string" &&
          body.assignedUsers.trim()
        ) {
          // Single user ID - convert to JSON array
          update.assignedUsers = JSON.stringify([body.assignedUsers.trim()]);
        } else {
          update.assignedUsers = null;
        }
      }

      setIf("title", body.title && String(body.title));
      setIf(
        "description",
        typeof body.description !== "undefined"
          ? String(body.description)
          : undefined,
      );
      setIf(
        "status",
        typeof body.status !== "undefined" ? String(body.status) : undefined,
      );
      setIf(
        "notes",
        typeof body.notes !== "undefined" ? String(body.notes) : undefined,
      );
      setIf(
        "date",
        typeof body.date !== "undefined" ? String(body.date) : undefined,
      );
      update.updatedAt = sql`(CURRENT_TIMESTAMP)`;

      const updated = (
        await db.update(tasks).set(update).where(eq(tasks.id, id)).returning()
      )[0];
      if (!updated) return res.status(404).json({ message: "Task not found" });
      return res.json(updated);
    } catch (error) {
      console.error("Error updating task:", error);
      return res.status(500).json({ message: "Failed to update task" });
    }
  });

  app.delete("/api/tasks/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params as any;
      await db.delete(tasks).where(eq(tasks.id, id));
      return res.json({ ok: true });
    } catch (error) {
      console.error("Error deleting task:", error);
      return res.status(500).json({ message: "Failed to delete task" });
    }
  });

  // Notes routes
  app.get("/api/notes", isAuthenticated, async (req: any, res) => {
    try {
      const {
        page = "1",
        pageSize = "10",
        status,
        assignedEmployee,
        search,
        createdBy,
      } = req.query as any;
      const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
      const sizeNum = Math.max(1, parseInt(String(pageSize), 10) || 10);

      const filters: any = {};
      if (status) filters.status = status;
      if (assignedEmployee) filters.assignedEmployee = assignedEmployee;
      if (search) filters.search = search;
      if (createdBy) filters.createdBy = createdBy;

      const result = await storage.getNotes(pageNum, sizeNum, filters);
      res.json(result);
    } catch (error) {
      console.error("Error fetching notes:", error);
      res.status(500).json({ message: "Failed to fetch notes" });
    }
  });

  app.post("/api/notes", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const noteData = insertNoteSchema.parse(req.body);
      const note = await storage.createNote({ ...noteData, createdBy: userId });
      res.status(201).json(note);
    } catch (error) {
      console.error("Error creating note:", error);
      res.status(500).json({ message: "Failed to create note" });
    }
  });

  app.patch("/api/notes/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params as any;
      const updateData = req.body || {};
      const updated = await storage.updateNote(id, updateData);
      if (!updated) return res.status(404).json({ message: "Note not found" });
      res.json(updated);
    } catch (error) {
      console.error("Error updating note:", error);
      res.status(500).json({ message: "Failed to update note" });
    }
  });

  app.delete("/api/notes/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params as any;
      const deleted = await storage.deleteNote(id);
      if (!deleted) return res.status(404).json({ message: "Note not found" });
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting note:", error);
      res.status(500).json({ message: "Failed to delete note" });
    }
  });

  // Get all users for employee dropdown
  app.get("/api/users/dropdown", isAuthenticated, async (req: any, res) => {
    try {
      const all = await storage.getAllUsers();
      const activeOnly = (all || []).filter((u: any) => u.active !== false);
      const users = activeOnly.map((u: any) => ({
        id: u.id,
        email: u.email,
        first_name: u.firstName,
        last_name: u.lastName,
        role: u.role,
      }));
      return res.json({ users });
    } catch (error) {
      console.error("Error fetching users for dropdown:", error);
      return res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Backward-compat: simple users list for selects
  app.get("/api/users", isAuthenticated, async (req: any, res) => {
    try {
      const all = await storage.getAllUsers();
      const activeOnly = (all || []).filter((u: any) => u.active !== false);
      const users = activeOnly.map((u: any) => ({
        id: u.id,
        email: u.email,
        first_name: u.firstName,
        last_name: u.lastName,
        role: u.role,
      }));
      return res.json({ users });
    } catch (error) {
      console.error("Error fetching users:", error);
      return res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // ========================================
  // CDL Feature Routes Registration
  // ========================================
  console.log("Registering CDL feature routes...");
  registerCDLRoutes(app);
  registerCDLPublicRoutes(app);
  registerCDLImageRoutes(app);
  registerCDLCouponRoutes(app);
  console.log("✅ CDL routes registered");

  // ========================================
  // V1 API Routes Registration
  // ========================================
  console.log("Registering V1 API routes...");
  registerV1Routes(app);
  console.log("✅ V1 API routes registered");

  // ========================================
  // Admin Calendar Routes Registration
  // ========================================
  console.log("Registering Admin Calendar routes...");
  registerAdminCalendarRoutes(app);
  console.log("✅ Admin Calendar routes registered");

  // ========================================
  // Reminder Routes
  // ========================================
  console.log("Registering Reminder routes...");
  app.use('/api/reminders', reminderRoutes);
  console.log("✅ Reminder routes registered");

  // ========================================
  // Failed Confirmations Routes
  // ========================================
  console.log("Registering Failed Confirmations routes...");
  const { registerFailedConfirmationsRoutes } = await import('./failed-confirmations-routes');
  registerFailedConfirmationsRoutes(app);

  // ========================================
  // Cash Management Routes Registration
  // ========================================
  console.log("Registering Cash Management routes...");
  registerCashRoutes(app);
  console.log("✅ Cash Management routes registered");

  const server = createServer(app);
  return server;
}
