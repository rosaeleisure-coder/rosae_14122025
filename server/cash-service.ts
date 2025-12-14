import { db } from "./db";
import { eq, and, desc, gte, lte, isNull, sql } from "drizzle-orm";
import {
  cashTransactions,
  cashHandins,
  cashHandinItems,
  venueSettings,
  activityLogs,
  users,
  bookings,
  type InsertCashTransaction,
  type InsertCashHandin,
  type CashTransaction,
  type CashHandin,
} from "@shared/schema";
import { formatInTimeZone, toZonedTime } from "date-fns-tz";
import { format, parseISO, startOfDay, endOfDay } from "date-fns";

/**
 * Cash Service
 * Handles all cash transaction operations with proper timezone handling,
 * integer cents arithmetic, and audit logging.
 */

// Default venue timezone (should be configurable via venue settings)
const DEFAULT_TIMEZONE = "Asia/Kolkata";
const DEFAULT_CURRENCY = "INR";

/**
 * Get venue settings (timezone and currency)
 */
export async function getVenueSettings() {
  const settings = await db.select().from(venueSettings).limit(1);
  if (settings.length === 0) {
    // Return default settings if none configured
    return {
      timezone: DEFAULT_TIMEZONE,
      currency: DEFAULT_CURRENCY,
    };
  }
  return {
    timezone: settings[0].timezone,
    currency: settings[0].currency,
  };
}

/**
 * Get "today" in venue timezone as YYYY-MM-DD
 */
export async function getVenueToday(): Promise<string> {
  const { timezone } = await getVenueSettings();
  const now = new Date();
  return formatInTimeZone(now, timezone, "yyyy-MM-dd");
}

/**
 * Convert date string to venue timezone boundaries (start and end of day)
 */
export async function getVenueDateBoundaries(dateStr: string) {
  const { timezone } = await getVenueSettings();
  const date = parseISO(dateStr);

  // Get start and end of day in venue timezone
  const startOfDayVenue = startOfDay(toZonedTime(date, timezone));
  const endOfDayVenue = endOfDay(toZonedTime(date, timezone));

  return {
    start: formatInTimeZone(startOfDayVenue, timezone, "yyyy-MM-dd'T'HH:mm:ssXXX"),
    end: formatInTimeZone(endOfDayVenue, timezone, "yyyy-MM-dd'T'HH:mm:ssXXX"),
  };
}

/**
 * Convert amount in currency to cents
 */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

/**
 * Convert cents to currency amount
 */
export function fromCents(cents: number): number {
  return cents / 100;
}

/**
 * Format amount with currency
 */
export async function formatCurrency(cents: number): Promise<string> {
  const { currency } = await getVenueSettings();
  const amount = fromCents(cents);

  // Basic formatting - can be enhanced with Intl.NumberFormat
  if (currency === "INR") {
    return `₹${amount.toFixed(2)}`;
  }
  return `${currency} ${amount.toFixed(2)}`;
}

/**
 * Create activity log for cash operations
 */
async function logCashActivity(
  userId: string,
  action: string,
  resourceType: string,
  resourceId: string,
  details: string
) {
  try {
    await db.insert(activityLogs).values({
      userId,
      action,
      resourceType,
      resourceId,
      details,
    });
  } catch (error) {
    console.error("Failed to create activity log:", error);
  }
}

/**
 * Create a cash transaction
 */
export async function createCashTransaction(
  transaction: Omit<InsertCashTransaction, "currency"> & { createdBy: string },
  options: { skipActivityLog?: boolean } = {}
): Promise<CashTransaction> {
  const { currency } = await getVenueSettings();

  // Validate amount is in cents (integer)
  if (!Number.isInteger(transaction.amountCents)) {
    throw new Error("Amount must be in integer cents");
  }

  // Insert transaction
  const [created] = await db
    .insert(cashTransactions)
    .values({
      ...transaction,
      currency,
      reconciled: false,
    })
    .returning();

  // Log activity
  if (!options.skipActivityLog) {
    const action = `created_cash_transaction_${transaction.transactionType}`;
    const amount = await formatCurrency(transaction.amountCents);
    const details = `Created ${transaction.transactionType} transaction of ${amount}${transaction.note ? `: ${transaction.note}` : ""}`;

    await logCashActivity(
      transaction.createdBy,
      action,
      "cash_transaction",
      created.id,
      details
    );
  }

  return created;
}

/**
 * Create cash transaction from booking payment
 */
export async function createCashTransactionFromBooking(
  bookingId: string,
  employeeId: string,
  cashAmount: number,
  paymentSource: "booking_payment" | "snacks",
  createdBy: string
): Promise<CashTransaction | null> {
  if (cashAmount <= 0) {
    return null; // No cash transaction needed
  }

  const amountCents = toCents(cashAmount);

  return createCashTransaction({
    amountCents,
    transactionType: "collected",
    employeeId,
    bookingId,
    paymentSource,
    note: `Cash collected from booking`,
    createdBy,
  });
}

/**
 * Sync booking cash transaction (create, update, or delete)
 */
export async function syncBookingCashTransaction(
  bookingId: string,
  employeeId: string,
  cashAmount: number,
  paymentSource: "booking_payment" | "snacks",
  createdBy: string
): Promise<void> {
  // Find existing transaction
  const existing = await db
    .select()
    .from(cashTransactions)
    .where(
      and(
        eq(cashTransactions.bookingId, bookingId),
        eq(cashTransactions.paymentSource, paymentSource),
        eq(cashTransactions.transactionType, "collected")
      )
    )
    .limit(1);

  const transaction = existing[0];
  const amountCents = toCents(cashAmount);

  if (transaction) {
    if (cashAmount <= 0) {
      // Delete if amount is 0
      await db
        .delete(cashTransactions)
        .where(eq(cashTransactions.id, transaction.id));
    } else if (transaction.amountCents !== amountCents) {
      // Update if amount changed
      await db
        .update(cashTransactions)
        .set({
          amountCents,
          employeeId, // Update employee if changed? Maybe keep original? Let's update.
          updatedAt: new Date(),
          createdAt: new Date(), // Update createdAt to move transaction to "today" for reporting
        } as any) // Cast to any because updatedAt might not be in schema or inferred correctly
        .where(eq(cashTransactions.id, transaction.id));
    }
  } else if (cashAmount > 0) {
    // Create new
    await createCashTransaction({
      amountCents,
      transactionType: "collected",
      employeeId,
      bookingId,
      paymentSource,
      note: `Cash collected from booking`,
      createdBy,
    });
  }
}

/**
 * Create cash refund transaction
 */
export async function createCashRefundTransaction(
  bookingId: string,
  employeeId: string,
  refundAmount: number,
  reason: string,
  createdBy: string
): Promise<CashTransaction> {
  const amountCents = -Math.abs(toCents(refundAmount)); // Negative amount for refunds

  return createCashTransaction({
    amountCents,
    transactionType: "refund",
    employeeId,
    bookingId,
    paymentSource: "refund",
    note: `Cash refund: ${reason}`,
    metadata: JSON.stringify({
      originalBookingId: bookingId,
      refundReason: reason,
    }),
    createdBy,
  });
}

/**
 * Create manual adjustment transaction (admin only)
 */
export async function createAdjustmentTransaction(
  employeeId: string,
  amountCents: number,
  reason: string,
  createdBy: string,
  adminNote?: string
): Promise<CashTransaction> {
  return createCashTransaction({
    amountCents,
    transactionType: "adjustment",
    employeeId,
    note: reason,
    metadata: JSON.stringify({
      adminNote,
      adjustedBy: createdBy,
    }),
    createdBy,
  });
}

/**
 * Create float transaction (initial petty cash)
 */
export async function createFloatTransaction(
  employeeId: string,
  amountCents: number,
  note: string,
  createdBy: string
): Promise<CashTransaction> {
  return createCashTransaction({
    amountCents,
    transactionType: "float",
    employeeId,
    paymentSource: "float",
    note,
    createdBy,
  });
}

/**
 * Get cash transactions for a date with filters
 */
export async function getCashTransactionsForDate(
  date: string,
  filters: {
    employeeId?: string;
    reconciled?: boolean;
    transactionType?: string;
    bookingId?: string;
  } = {}
): Promise<CashTransaction[]> {
  const { start, end } = await getVenueDateBoundaries(date);

  // Convert ISO strings to Date objects for MySQL
  const startDate = new Date(start);
  const endDate = new Date(end);

  // Apply filters
  const conditions: any[] = [
    gte(cashTransactions.createdAt, startDate),
    lte(cashTransactions.createdAt, endDate),
  ];

  if (filters.employeeId) {
    conditions.push(eq(cashTransactions.employeeId, filters.employeeId));
  }

  if (filters.reconciled !== undefined) {
    conditions.push(eq(cashTransactions.reconciled, filters.reconciled));
  }

  if (filters.transactionType) {
    conditions.push(eq(cashTransactions.transactionType, filters.transactionType));
  }

  if (filters.bookingId) {
    conditions.push(eq(cashTransactions.bookingId, filters.bookingId));
  }

  const transactions = await db
    .select()
    .from(cashTransactions)
    .where(and(...conditions))
    .orderBy(desc(cashTransactions.createdAt));

  return transactions;
}

/**
 * Get per-employee cash summary for a date
 */
export async function getEmployeeCashSummary(
  date: string,
  employeeId?: string
) {
  const transactions = await getCashTransactionsForDate(date, { employeeId });

  // Group by employee
  const summaryMap = new Map<string, {
    employeeId: string;
    totalCents: number;
    reconciledCents: number;
    unreconciledCents: number;
    transactionCount: number;
    unreconciledCount: number;
  }>();

  for (const txn of transactions) {
    if (!summaryMap.has(txn.employeeId)) {
      summaryMap.set(txn.employeeId, {
        employeeId: txn.employeeId,
        totalCents: 0,
        reconciledCents: 0,
        unreconciledCents: 0,
        transactionCount: 0,
        unreconciledCount: 0,
      });
    }

    const summary = summaryMap.get(txn.employeeId)!;
    summary.totalCents += txn.amountCents;
    summary.transactionCount++;

    if (txn.reconciled) {
      summary.reconciledCents += txn.amountCents;
    } else {
      summary.unreconciledCents += txn.amountCents;
      summary.unreconciledCount++;
    }
  }

  return Array.from(summaryMap.values());
}

/**
 * Get cash transactions for a date range with pagination
 */
export async function getCashTransactionsForDateRange(
  startDate: string,
  endDate: string,
  filters: {
    employeeId?: string;
    reconciled?: boolean;
    transactionType?: string;
    page?: number;
    pageSize?: number;
  } = {}
): Promise<{
  transactions: CashTransaction[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  groupedByDate: Record<string, { transactions: CashTransaction[]; totalCents: number }>;
}> {
  const page = filters.page || 1;
  const pageSize = filters.pageSize || 20;
  const offset = (page - 1) * pageSize;

  // Get date boundaries for start and end dates
  const { start: startBoundary } = await getVenueDateBoundaries(startDate);
  const { end: endBoundary } = await getVenueDateBoundaries(endDate);

  // Convert ISO strings to Date objects for MySQL
  const startBoundaryDate = new Date(startBoundary);
  const endBoundaryDate = new Date(endBoundary);

  // Build filter conditions
  const conditions: any[] = [
    gte(cashTransactions.createdAt, startBoundaryDate),
    lte(cashTransactions.createdAt, endBoundaryDate),
  ];

  if (filters.employeeId) {
    conditions.push(eq(cashTransactions.employeeId, filters.employeeId));
  }

  if (filters.reconciled !== undefined) {
    conditions.push(eq(cashTransactions.reconciled, filters.reconciled));
  }

  if (filters.transactionType) {
    conditions.push(eq(cashTransactions.transactionType, filters.transactionType));
  }

  // Get total count
  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(cashTransactions)
    .where(and(...conditions));

  const total = countResult[0]?.count || 0;
  const totalPages = Math.ceil(total / pageSize);

  // Get paginated transactions
  const transactions = await db
    .select()
    .from(cashTransactions)
    .where(and(...conditions))
    .orderBy(desc(cashTransactions.createdAt))
    .limit(pageSize)
    .offset(offset);

  // Group transactions by date
  const groupedByDate: Record<string, { transactions: CashTransaction[]; totalCents: number }> = {};

  for (const txn of transactions) {
    const date = format(new Date(txn.createdAt), 'yyyy-MM-dd');
    if (!groupedByDate[date]) {
      groupedByDate[date] = { transactions: [], totalCents: 0 };
    }
    groupedByDate[date].transactions.push(txn);
    groupedByDate[date].totalCents += txn.amountCents;
  }

  return {
    transactions,
    total,
    page,
    pageSize,
    totalPages,
    groupedByDate,
  };
}

/**
 * Create cash handin with transactions
 */
export async function createCashHandin(
  handin: Omit<InsertCashHandin, "currency"> & { createdBy: string },
  transactionIds: string[]
): Promise<CashHandin> {
  const { currency } = await getVenueSettings();

  // Validate variance calculation
  const calculatedVariance = handin.countedTotalCents - handin.reportedTotalCents;
  if (calculatedVariance !== handin.varianceCents) {
    throw new Error("Variance calculation mismatch");
  }

  // Require variance reason if variance != 0
  if (handin.varianceCents !== 0 && !handin.varianceReason) {
    throw new Error("Variance reason required when counted != reported");
  }

  // Check for existing pending handin for this employee+date
  const existingHandin = await db
    .select()
    .from(cashHandins)
    .where(
      and(
        eq(cashHandins.employeeId, handin.employeeId),
        eq(cashHandins.handinDate, handin.handinDate),
        eq(cashHandins.status, "pending")
      )
    )
    .limit(1);

  if (existingHandin.length > 0) {
    throw new Error(
      `A pending handin already exists for this employee and date. Please complete or cancel the existing handin first.`
    );
  }

  // Fetch transactions to validate
  const transactions = await db
    .select()
    .from(cashTransactions)
    .where(
      and(
        sql`${cashTransactions.id} IN ${transactionIds}`,
        eq(cashTransactions.employeeId, handin.employeeId),
        eq(cashTransactions.reconciled, false)
      )
    );

  if (transactions.length !== transactionIds.length) {
    throw new Error("Some transactions are invalid or already reconciled");
  }

  // Calculate reported total from transactions
  const actualReported = transactions.reduce((sum, txn) => sum + txn.amountCents, 0);
  if (actualReported !== handin.reportedTotalCents) {
    throw new Error(
      `Reported total (${handin.reportedTotalCents}) does not match sum of transactions (${actualReported})`
    );
  }

  // Begin transaction
  const [createdHandin] = await db
    .insert(cashHandins)
    .values({
      ...handin,
      currency,
      status: "pending",
    })
    .returning();

  // Create handin items
  for (const txnId of transactionIds) {
    await db.insert(cashHandinItems).values({
      handinId: createdHandin.id,
      transactionId: txnId,
    });
  }

  // Mark transactions as reconciled
  for (const txnId of transactionIds) {
    await db
      .update(cashTransactions)
      .set({
        reconciled: true,
        reconciledAt: new Date().toISOString(),
        handinId: createdHandin.id,
      })
      .where(eq(cashTransactions.id, txnId));
  }

  // Log activity
  const amount = await formatCurrency(handin.countedTotalCents);
  const varianceStr = handin.varianceCents !== 0
    ? ` (variance: ${await formatCurrency(Math.abs(handin.varianceCents))}${handin.varianceCents < 0 ? " short" : " over"})`
    : "";

  await logCashActivity(
    handin.createdBy,
    "created_cash_handin",
    "cash_handin",
    createdHandin.id,
    `Created cash handin of ${amount} for ${handin.handinDate}${varianceStr}`
  );

  return createdHandin;
}

/**
 * Get handins for employee and date
 */
export async function getHandinsForEmployeeAndDate(
  employeeId: string,
  date: string
): Promise<CashHandin[]> {
  return db
    .select()
    .from(cashHandins)
    .where(
      and(
        eq(cashHandins.employeeId, employeeId),
        eq(cashHandins.handinDate, date)
      )
    )
    .orderBy(desc(cashHandins.createdAt));
}

/**
 * Get last handin date for employee
 */
export async function getLastHandinForEmployee(
  employeeId: string
): Promise<CashHandin | null> {
  const handins = await db
    .select()
    .from(cashHandins)
    .where(eq(cashHandins.employeeId, employeeId))
    .orderBy(desc(cashHandins.createdAt))
    .limit(1);

  return handins[0] || null;
}

/**
 * Approve/process handin (admin only)
 */
export async function processHandin(
  handinId: string,
  processedBy: string,
  status: "approved" | "reconciled"
): Promise<CashHandin> {
  const [updated] = await db
    .update(cashHandins)
    .set({
      status,
      processedBy,
      processedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
    .where(eq(cashHandins.id, handinId))
    .returning();

  if (!updated) {
    throw new Error("Handin not found");
  }

  // Log activity
  await logCashActivity(
    processedBy,
    `processed_handin_${status}`,
    "cash_handin",
    handinId,
    `Processed handin as ${status}`
  );

  return updated;
}

/**
 * Export cash data for date range
 */
export async function exportCashData(
  startDate: string,
  endDate: string,
  filters: {
    employeeId?: string;
  } = {}
) {
  // Get all transactions in range
  const { start: startBoundary } = await getVenueDateBoundaries(startDate);
  const { end: endBoundary } = await getVenueDateBoundaries(endDate);

  // Convert ISO strings to Date objects for MySQL
  const startBoundaryDate = new Date(startBoundary);
  const endBoundaryDate = new Date(endBoundary);

  const conditions: any[] = [
    gte(cashTransactions.createdAt, startBoundaryDate),
    lte(cashTransactions.createdAt, endBoundaryDate),
  ];

  if (filters.employeeId) {
    conditions.push(eq(cashTransactions.employeeId, filters.employeeId));
  }

  const transactions = await db
    .select({
      transaction: cashTransactions,
      employee: users,
      booking: bookings,
    })
    .from(cashTransactions)
    .leftJoin(users, eq(cashTransactions.employeeId, users.id))
    .leftJoin(bookings, eq(cashTransactions.bookingId, bookings.id))
    .where(and(...conditions))
    .orderBy(desc(cashTransactions.createdAt));

  // Get handins in range
  const handins = await db
    .select({
      handin: cashHandins,
      employee: users,
    })
    .from(cashHandins)
    .leftJoin(users, eq(cashHandins.employeeId, users.id))
    .where(
      and(
        gte(cashHandins.handinDate, startDate),
        lte(cashHandins.handinDate, endDate),
        filters.employeeId ? eq(cashHandins.employeeId, filters.employeeId) : sql`1=1`
      )
    )
    .orderBy(desc(cashHandins.handinDate));

  return {
    transactions,
    handins,
  };
}
