import type { Express, Request, Response } from "express";
import { isAuthenticated } from "./devAuth";
import {
  getVenueToday,
  getCashTransactionsForDate,
  getCashTransactionsForDateRange,
  getEmployeeCashSummary,
  createCashTransaction,
  createCashHandin,
  createAdjustmentTransaction,
  createFloatTransaction,
  processHandin,
  exportCashData,
  toCents,
  fromCents,
  getLastHandinForEmployee,
} from "./cash-service";
import { db } from "./db";
import { eq } from "drizzle-orm";
import { users, insertCashTransactionSchema, insertCashHandinSchema } from "@shared/schema";
import { z } from "zod";
import { EventEmitter } from "events";

// SSE event emitter for real-time updates
const cashEventEmitter = new EventEmitter();

// Broadcast cash update to all connected clients
function broadcastCashUpdate(date: string, data: any) {
  cashEventEmitter.emit("cash-update", { date, data });
}

// Middleware to check if user is admin
async function isAdmin(req: any, res: Response, next: any) {
  if (!req.user || !req.user.claims || !req.user.claims.sub) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    // Fetch user from database to get role
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, req.user.claims.sub))
      .limit(1);

    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    if (user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    next();
  } catch (error) {
    console.error("isAdmin middleware error:", error);
    return res.status(500).json({ message: "Failed to verify admin status" });
  }
}

/**
 * Register cash management routes
 */
export function registerCashRoutes(app: Express) {
  /**
   * GET /api/cash?date=YYYY-MM-DD&employeeId=...&reconciled=true/false
   * Returns cash data for a specific date with filters
   */
  app.get("/api/cash", isAuthenticated, async (req: any, res) => {
    try {
      const { date: queryDate, employeeId, reconciled, page = "1", limit = "50" } = req.query;

      // Use provided date or default to venue's "today"
      const date = queryDate || (await getVenueToday());

      // Build filters
      const filters: any = {};
      if (employeeId) filters.employeeId = employeeId;
      if (reconciled !== undefined) filters.reconciled = reconciled === "true";

      // Get transactions
      const transactions = await getCashTransactionsForDate(date, filters);

      // Get employee summaries
      const summaries = await getEmployeeCashSummary(date, employeeId);

      // Enrich summaries with employee details
      const employeeMap = new Map();
      for (const summary of summaries) {
        if (!employeeMap.has(summary.employeeId)) {
          const [employee] = await db
            .select()
            .from(users)
            .where(eq(users.id, summary.employeeId))
            .limit(1);
          employeeMap.set(summary.employeeId, employee);
        }
      }

      const enrichedSummaries = summaries.map((s) => ({
        ...s,
        employee: employeeMap.get(s.employeeId),
      }));

      // Calculate totals
      const totalCents = summaries.reduce((sum, s) => sum + s.totalCents, 0);
      const reconciledCents = summaries.reduce((sum, s) => sum + s.reconciledCents, 0);
      const unreconciledCents = summaries.reduce((sum, s) => sum + s.unreconciledCents, 0);

      // Pagination
      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);
      const startIdx = (pageNum - 1) * limitNum;
      const endIdx = startIdx + limitNum;
      const paginatedTransactions = transactions.slice(startIdx, endIdx);

      // Role-based access: employees can only see their own data
      if (req.user.role === "employee") {
        const filteredSummaries = enrichedSummaries.filter(
          (s) => s.employeeId === req.user.id
        );
        const filteredTransactions = paginatedTransactions.filter(
          (t) => t.employeeId === req.user.id
        );

        return res.json({
          date,
          totals: {
            totalCents: filteredSummaries.reduce((sum, s) => sum + s.totalCents, 0),
            reconciledCents: filteredSummaries.reduce((sum, s) => sum + s.reconciledCents, 0),
            unreconciledCents: filteredSummaries.reduce((sum, s) => sum + s.unreconciledCents, 0),
          },
          summaries: filteredSummaries,
          transactions: filteredTransactions,
          pagination: {
            page: pageNum,
            limit: limitNum,
            total: filteredTransactions.length,
          },
        });
      }

      res.json({
        date,
        totals: {
          totalCents,
          reconciledCents,
          unreconciledCents,
        },
        summaries: enrichedSummaries,
        transactions: paginatedTransactions,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: transactions.length,
        },
      });
    } catch (error) {
      console.error("GET /api/cash error:", error);
      res.status(500).json({
        message: error instanceof Error ? error.message : "Failed to fetch cash data",
      });
    }
  });

  /**
   * GET /api/cash/range?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&page=1&pageSize=20
   * Returns cash data for a date range with pagination
   */
  app.get("/api/cash/range", isAuthenticated, async (req: any, res) => {
    try {
      const {
        startDate,
        endDate,
        employeeId,
        reconciled,
        page = "1",
        pageSize = "20",
      } = req.query;

      if (!startDate || !endDate) {
        return res.status(400).json({
          message: "startDate and endDate are required",
        });
      }

      // Build filters
      const filters: any = {
        page: parseInt(page),
        pageSize: parseInt(pageSize),
      };

      if (employeeId) filters.employeeId = employeeId;
      if (reconciled !== undefined) filters.reconciled = reconciled === "true";

      // Get transactions with pagination
      const result = await getCashTransactionsForDateRange(
        startDate,
        endDate,
        filters
      );

      // Enrich transactions with employee and booking details
      const employeeMap = new Map();
      const enrichedTransactions = [];

      for (const txn of result.transactions) {
        // Get employee details
        if (!employeeMap.has(txn.employeeId)) {
          const [employee] = await db
            .select()
            .from(users)
            .where(eq(users.id, txn.employeeId))
            .limit(1);
          employeeMap.set(txn.employeeId, employee);
        }

        enrichedTransactions.push({
          ...txn,
          employee: employeeMap.get(txn.employeeId),
        });
      }

      // Calculate totals
      const totalCents = result.transactions.reduce(
        (sum, t) => sum + t.amountCents,
        0
      );
      const reconciledCents = result.transactions
        .filter((t) => t.reconciled)
        .reduce((sum, t) => sum + t.amountCents, 0);
      const unreconciledCents = result.transactions
        .filter((t) => !t.reconciled)
        .reduce((sum, t) => sum + t.amountCents, 0);

      res.json({
        startDate,
        endDate,
        totals: {
          totalCents,
          reconciledCents,
          unreconciledCents,
        },
        transactions: enrichedTransactions,
        groupedByDate: result.groupedByDate,
        pagination: {
          page: result.page,
          pageSize: result.pageSize,
          total: result.total,
          totalPages: result.totalPages,
        },
      });
    } catch (error) {
      console.error("GET /api/cash/range error:", error);
      res.status(500).json({
        message:
          error instanceof Error ? error.message : "Failed to fetch cash data",
      });
    }
  });

  /**
   * GET /api/cash/employee/:id?date=YYYY-MM-DD
   * Returns employee-specific cash data
   */
  app.get("/api/cash/employee/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { date: queryDate } = req.query;

      // Authorization: employees can only view their own data
      if (req.user.role === "employee" && req.user.id !== id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const date = queryDate || (await getVenueToday());

      // Get employee info
      const [employee] = await db.select().from(users).where(eq(users.id, id)).limit(1);

      if (!employee) {
        return res.status(404).json({ message: "Employee not found" });
      }

      // Get transactions and summary
      const transactions = await getCashTransactionsForDate(date, { employeeId: id });
      const summaries = await getEmployeeCashSummary(date, id);
      const summary = summaries[0] || {
        employeeId: id,
        totalCents: 0,
        reconciledCents: 0,
        unreconciledCents: 0,
        transactionCount: 0,
        unreconciledCount: 0,
      };

      // Get last handin
      const lastHandin = await getLastHandinForEmployee(id);

      res.json({
        date,
        employee,
        summary,
        transactions,
        lastHandin,
      });
    } catch (error) {
      console.error("GET /api/cash/employee/:id error:", error);
      res.status(500).json({
        message: error instanceof Error ? error.message : "Failed to fetch employee cash data",
      });
    }
  });

  /**
   * POST /api/cash/manual
   * Create manual cash transaction
   */
  app.post("/api/cash/manual", isAuthenticated, async (req: any, res) => {
    try {
      const schema = z.object({
        amount: z.number().positive(),
        note: z.string().min(1),
        employeeId: z.string().optional(),
      });

      const body = schema.parse(req.body);

      // Use provided employeeId or current user
      const employeeId = body.employeeId || req.user.id;

      // Authorization: employees can only create for themselves
      if (req.user.role === "employee" && employeeId !== req.user.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const amountCents = toCents(body.amount);

      const transaction = await createCashTransaction(
        {
          amountCents,
          transactionType: "manual",
          employeeId,
          paymentSource: "manual",
          note: body.note,
          createdBy: req.user.id,
        },
        {}
      );

      // Broadcast update
      const date = await getVenueToday();
      broadcastCashUpdate(date, { type: "transaction_created", transaction });

      res.json({ ok: true, transaction });
    } catch (error) {
      console.error("POST /api/cash/manual error:", error);
      res.status(400).json({
        message: error instanceof Error ? error.message : "Failed to create manual transaction",
      });
    }
  });

  /**
   * POST /api/cash/float
   * Create float transaction (initial petty cash)
   */
  app.post("/api/cash/float", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const schema = z.object({
        amount: z.number().positive(),
        employeeId: z.string().min(1),
        note: z.string().min(1),
      });

      const body = schema.parse(req.body);
      const amountCents = toCents(body.amount);

      const transaction = await createFloatTransaction(
        body.employeeId,
        amountCents,
        body.note,
        req.user.id
      );

      // Broadcast update
      const date = await getVenueToday();
      broadcastCashUpdate(date, { type: "float_created", transaction });

      res.json({ ok: true, transaction });
    } catch (error) {
      console.error("POST /api/cash/float error:", error);
      res.status(400).json({
        message: error instanceof Error ? error.message : "Failed to create float transaction",
      });
    }
  });

  /**
   * POST /api/cash/handin
   * Create cash handin
   */
  app.post("/api/cash/handin", isAuthenticated, async (req: any, res) => {
    try {
      const schema = z.object({
        employeeId: z.string().min(1),
        handinDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        transactionIds: z.array(z.string()),
        reportedTotalCents: z.number().int(),
        countedTotalCents: z.number().int(),
        varianceReason: z.string().optional(),
      });

      const body = schema.parse(req.body);

      // Authorization: employees can only create handins for themselves
      if (req.user.role === "employee" && body.employeeId !== req.user.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Calculate variance
      const varianceCents = body.countedTotalCents - body.reportedTotalCents;

      const handin = await createCashHandin(
        {
          employeeId: body.employeeId,
          handinDate: body.handinDate,
          reportedTotalCents: body.reportedTotalCents,
          countedTotalCents: body.countedTotalCents,
          varianceCents,
          varianceReason: body.varianceReason,
          createdBy: req.user.id,
        },
        body.transactionIds
      );

      // Broadcast update
      broadcastCashUpdate(body.handinDate, {
        type: "handin_created",
        handin,
      });

      res.json({ ok: true, handin });
    } catch (error) {
      console.error("POST /api/cash/handin error:", error);
      res.status(400).json({
        message: error instanceof Error ? error.message : "Failed to create handin",
      });
    }
  });

  /**
   * POST /api/cash/handin/:id/process
   * Process/approve handin (admin only)
   */
  app.post("/api/cash/handin/:id/process", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      const schema = z.object({
        status: z.enum(["approved", "reconciled"]),
      });

      const body = schema.parse(req.body);

      const handin = await processHandin(id, req.user.id, body.status);

      // Broadcast update
      broadcastCashUpdate(handin.handinDate, {
        type: "handin_processed",
        handin,
      });

      res.json({ ok: true, handin });
    } catch (error) {
      console.error("POST /api/cash/handin/:id/process error:", error);
      res.status(400).json({
        message: error instanceof Error ? error.message : "Failed to process handin",
      });
    }
  });

  /**
   * POST /api/cash/adjustment
   * Create adjustment transaction (admin only)
   */
  app.post("/api/cash/adjustment", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const schema = z.object({
        employeeId: z.string().min(1),
        amount: z.number(), // Can be positive or negative
        reason: z.string().min(1),
        adminNote: z.string().optional(),
      });

      const body = schema.parse(req.body);
      const amountCents = toCents(body.amount);

      const transaction = await createAdjustmentTransaction(
        body.employeeId,
        amountCents,
        body.reason,
        req.user.id,
        body.adminNote
      );

      // Broadcast update
      const date = await getVenueToday();
      broadcastCashUpdate(date, {
        type: "adjustment_created",
        transaction,
      });

      res.json({ ok: true, transaction });
    } catch (error) {
      console.error("POST /api/cash/adjustment error:", error);
      res.status(400).json({
        message: error instanceof Error ? error.message : "Failed to create adjustment",
      });
    }
  });

  /**
   * GET /api/cash/export?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&format=csv&employeeId=...
   * Export cash data
   */
  app.get("/api/cash/export", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const schema = z.object({
        startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        format: z.enum(["csv", "json"]).default("csv"),
        employeeId: z.string().optional(),
      });

      const query = schema.parse(req.query);

      const data = await exportCashData(query.startDate, query.endDate, {
        employeeId: query.employeeId,
      });

      if (query.format === "json") {
        return res.json(data);
      }

      // CSV format
      const csv = convertToCsv(data);
      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename=cash-export-${query.startDate}-${query.endDate}.csv`
      );
      res.send(csv);
    } catch (error) {
      console.error("GET /api/cash/export error:", error);
      res.status(400).json({
        message: error instanceof Error ? error.message : "Failed to export cash data",
      });
    }
  });

  /**
   * GET /api/cash/sse?date=YYYY-MM-DD
   * Server-Sent Events for real-time cash updates
   */
  app.get("/api/cash/sse", isAuthenticated, async (req: any, res) => {
    try {
      const { date: queryDate } = req.query;
      const date = queryDate || (await getVenueToday());

      // Set SSE headers
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders();

      // Send initial connection event
      res.write(`data: ${JSON.stringify({ type: "connected", date })}\n\n`);

      // Listen for cash updates
      const listener = (data: any) => {
        if (data.date === date) {
          res.write(`data: ${JSON.stringify(data.data)}\n\n`);
        }
      };

      cashEventEmitter.on("cash-update", listener);

      // Clean up on client disconnect
      req.on("close", () => {
        cashEventEmitter.off("cash-update", listener);
      });
    } catch (error) {
      console.error("GET /api/cash/sse error:", error);
      res.status(500).end();
    }
  });
}

/**
 * Convert export data to CSV format
 */
function convertToCsv(data: any): string {
  const lines: string[] = [];

  // Transactions section
  lines.push("TRANSACTIONS");
  lines.push("Date,Time,Employee,Amount,Type,Source,Booking ID,Note,Reconciled");

  for (const row of data.transactions) {
    const t = row.transaction;
    const employee = row.employee;
    const amount = fromCents(t.amountCents);

    lines.push(
      [
        t.createdAt?.substring(0, 10) || "",
        t.createdAt?.substring(11, 19) || "",
        `"${employee?.firstName || ""} ${employee?.lastName || ""}"`.trim(),
        amount.toFixed(2),
        t.transactionType,
        t.paymentSource || "",
        t.bookingId || "",
        `"${t.note || ""}"`,
        t.reconciled ? "Yes" : "No",
      ].join(",")
    );
  }

  lines.push("");
  lines.push("HANDINS");
  lines.push("Date,Employee,Reported,Counted,Variance,Status,Reason");

  for (const row of data.handins) {
    const h = row.handin;
    const employee = row.employee;
    const reported = fromCents(h.reportedTotalCents);
    const counted = fromCents(h.countedTotalCents);
    const variance = fromCents(h.varianceCents);

    lines.push(
      [
        h.handinDate,
        `"${employee?.firstName || ""} ${employee?.lastName || ""}"`.trim(),
        reported.toFixed(2),
        counted.toFixed(2),
        variance.toFixed(2),
        h.status,
        `"${h.varianceReason || ""}"`,
      ].join(",")
    );
  }

  return lines.join("\n");
}
