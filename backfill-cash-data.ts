/**
 * Cash Data Backfill Script
 * 
 * This script migrates historical cash payment data from the bookings table
 * into the new cash_transactions table.
 * 
 * IMPORTANT: 
 * - Run this script ONLY ONCE after deploying the cash management schema
 * - Test in staging environment first
 * - Review the dry-run output before committing data
 * - Script is idempotent - safe to re-run if interrupted
 * 
 * Usage:
 *   tsx backfill-cash-data.ts --dry-run         # Preview changes
 *   tsx backfill-cash-data.ts --commit          # Execute backfill
 *   tsx backfill-cash-data.ts --start-date=YYYY-MM-DD --end-date=YYYY-MM-DD --commit
 */

import "dotenv/config";
import { db } from "./server/db";
import { eq, and, gte, lte, isNotNull, sql } from "drizzle-orm";
import { bookings, cashTransactions, users } from "./shared/schema";
import { toCents } from "./server/cash-service";

interface BackfillOptions {
  dryRun: boolean;
  startDate?: string;
  endDate?: string;
  batchSize: number;
}

interface BackfillStats {
  bookingsProcessed: number;
  transactionsCreated: number;
  cashAmount: number;
  snacksAmount: number;
  refundsProcessed: number;
  errors: string[];
  warnings: string[];
}

/**
 * Main backfill function
 */
async function backfillCashData(options: BackfillOptions): Promise<BackfillStats> {
  const stats: BackfillStats = {
    bookingsProcessed: 0,
    transactionsCreated: 0,
    cashAmount: 0,
    snacksAmount: 0,
    refundsProcessed: 0,
    errors: [],
    warnings: [],
  };

  console.log("=".repeat(60));
  console.log("Cash Data Backfill Script");
  console.log("=".repeat(60));
  console.log(`Mode: ${options.dryRun ? "DRY RUN" : "COMMIT"}`);
  console.log(`Batch size: ${options.batchSize}`);
  if (options.startDate) console.log(`Start date: ${options.startDate}`);
  if (options.endDate) console.log(`End date: ${options.endDate}`);
  console.log("=".repeat(60));
  console.log("");

  // Get admin user for created_by field (or use system user)
  const adminUsers = await db
    .select()
    .from(users)
    .where(eq(users.role, "admin"))
    .limit(1);
  
  const systemUserId = adminUsers[0]?.id || "system";
  console.log(`Using system user ID: ${systemUserId}\n`);

  // Build query conditions
  const conditions: any[] = [];
  
  // Only process bookings with cash amounts
  conditions.push(
    sql`(${bookings.cashAmount} > 0 OR ${bookings.snacksCash} > 0 OR ${bookings.refundAmount} > 0)`
  );
  
  if (options.startDate) {
    conditions.push(gte(bookings.bookingDate, options.startDate));
  }
  
  if (options.endDate) {
    conditions.push(lte(bookings.bookingDate, options.endDate));
  }

  // Get total count
  const totalBookings = await db
    .select({ count: sql`count(*)` })
    .from(bookings)
    .where(and(...conditions));
  
  const total = Number(totalBookings[0]?.count || 0);
  console.log(`Found ${total} bookings with cash transactions to process\n`);

  if (total === 0) {
    console.log("No bookings to process. Exiting.");
    return stats;
  }

  // Process in batches
  let offset = 0;
  while (offset < total) {
    console.log(`Processing batch ${Math.floor(offset / options.batchSize) + 1}...`);
    
    const batch = await db
      .select()
      .from(bookings)
      .where(and(...conditions))
      .limit(options.batchSize)
      .offset(offset);

    for (const booking of batch) {
      try {
        await processBooking(booking, systemUserId, options.dryRun, stats);
        stats.bookingsProcessed++;
      } catch (error) {
        const errorMsg = `Error processing booking ${booking.id}: ${error instanceof Error ? error.message : String(error)}`;
        console.error(errorMsg);
        stats.errors.push(errorMsg);
      }
    }

    offset += options.batchSize;
    
    // Progress update
    const progress = Math.min(100, Math.round((offset / total) * 100));
    console.log(`Progress: ${progress}% (${Math.min(offset, total)}/${total})\n`);
  }

  // Print summary
  printSummary(stats, options.dryRun);
  
  return stats;
}

/**
 * Process a single booking and create cash transactions
 */
async function processBooking(
  booking: any,
  systemUserId: string,
  dryRun: boolean,
  stats: BackfillStats
): Promise<void> {
  const employeeId = booking.createdBy || systemUserId;
  
  // Check if transactions already exist for this booking (idempotence)
  const existing = await db
    .select()
    .from(cashTransactions)
    .where(eq(cashTransactions.bookingId, booking.id))
    .limit(1);
  
  if (existing.length > 0) {
    stats.warnings.push(`Skipping booking ${booking.id} - transactions already exist`);
    return;
  }

  // Create transaction for booking cash payment
  if (booking.cashAmount > 0) {
    const amountCents = toCents(booking.cashAmount);
    stats.cashAmount += booking.cashAmount;
    
    if (!dryRun) {
      await db.insert(cashTransactions).values({
        amountCents,
        currency: "INR",
        transactionType: "collected",
        employeeId,
        bookingId: booking.id,
        paymentSource: "booking_payment",
        note: `Historical booking payment - Backfilled on ${new Date().toISOString()}`,
        reconciled: false,
        createdBy: systemUserId,
        createdAt: booking.createdAt || new Date().toISOString(),
      });
    }
    
    stats.transactionsCreated++;
    console.log(
      `  ✓ Booking ${booking.id}: ₹${booking.cashAmount} (payment) - ${dryRun ? "DRY RUN" : "CREATED"}`
    );
  }

  // Create transaction for snacks cash
  if (booking.snacksCash > 0) {
    const amountCents = toCents(booking.snacksCash);
    stats.snacksAmount += booking.snacksCash;
    
    if (!dryRun) {
      await db.insert(cashTransactions).values({
        amountCents,
        currency: "INR",
        transactionType: "collected",
        employeeId,
        bookingId: booking.id,
        paymentSource: "snacks",
        note: `Historical snacks payment - Backfilled on ${new Date().toISOString()}`,
        reconciled: false,
        createdBy: systemUserId,
        createdAt: booking.createdAt || new Date().toISOString(),
      });
    }
    
    stats.transactionsCreated++;
    console.log(
      `  ✓ Booking ${booking.id}: ₹${booking.snacksCash} (snacks) - ${dryRun ? "DRY RUN" : "CREATED"}`
    );
  }

  // Create refund transaction if applicable
  if (booking.refundAmount > 0 && booking.refundStatus === "approved") {
    const amountCents = -Math.abs(toCents(booking.refundAmount));
    stats.refundsProcessed++;
    
    const refundNote = booking.refundReason
      ? `Refund: ${booking.refundReason} - Backfilled`
      : "Historical refund - Backfilled";
    
    if (!dryRun) {
      await db.insert(cashTransactions).values({
        amountCents,
        currency: "INR",
        transactionType: "refund",
        employeeId: booking.refundApprovedBy || systemUserId,
        bookingId: booking.id,
        paymentSource: "refund",
        note: refundNote,
        reconciled: false,
        createdBy: systemUserId,
        createdAt: booking.refundedAt || booking.updatedAt || new Date().toISOString(),
        metadata: JSON.stringify({
          originalBookingId: booking.id,
          refundReason: booking.refundReason,
          backfilled: true,
        }),
      });
    }
    
    stats.transactionsCreated++;
    console.log(
      `  ✓ Booking ${booking.id}: -₹${booking.refundAmount} (refund) - ${dryRun ? "DRY RUN" : "CREATED"}`
    );
  }
}

/**
 * Print summary statistics
 */
function printSummary(stats: BackfillStats, dryRun: boolean): void {
  console.log("\n" + "=".repeat(60));
  console.log("Backfill Summary");
  console.log("=".repeat(60));
  console.log(`Mode: ${dryRun ? "DRY RUN (no data committed)" : "COMMITTED"}`);
  console.log(`Bookings processed: ${stats.bookingsProcessed}`);
  console.log(`Transactions created: ${stats.transactionsCreated}`);
  console.log(`Total cash collected: ₹${stats.cashAmount.toFixed(2)}`);
  console.log(`Total snacks cash: ₹${stats.snacksAmount.toFixed(2)}`);
  console.log(`Refunds processed: ${stats.refundsProcessed}`);
  console.log(`Warnings: ${stats.warnings.length}`);
  console.log(`Errors: ${stats.errors.length}`);
  console.log("=".repeat(60));
  
  if (stats.warnings.length > 0) {
    console.log("\nWarnings:");
    stats.warnings.forEach((w, i) => console.log(`  ${i + 1}. ${w}`));
  }
  
  if (stats.errors.length > 0) {
    console.log("\nErrors:");
    stats.errors.forEach((e, i) => console.log(`  ${i + 1}. ${e}`));
  }
  
  if (dryRun) {
    console.log("\n⚠️  This was a DRY RUN. No data was committed.");
    console.log("Run with --commit flag to apply changes.");
  } else {
    console.log("\n✅ Backfill completed successfully!");
    console.log("Next steps:");
    console.log("  1. Verify the data in the cash_transactions table");
    console.log("  2. Check activity logs for audit trail");
    console.log("  3. Reconcile with existing financial reports");
  }
}

/**
 * Parse command-line arguments
 */
function parseArgs(): BackfillOptions {
  const args = process.argv.slice(2);
  
  const options: BackfillOptions = {
    dryRun: true,
    batchSize: 100,
  };
  
  for (const arg of args) {
    if (arg === "--commit") {
      options.dryRun = false;
    } else if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg.startsWith("--start-date=")) {
      options.startDate = arg.split("=")[1];
    } else if (arg.startsWith("--end-date=")) {
      options.endDate = arg.split("=")[1];
    } else if (arg.startsWith("--batch-size=")) {
      options.batchSize = parseInt(arg.split("=")[1], 10);
    } else if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    }
  }
  
  return options;
}

/**
 * Print help message
 */
function printHelp(): void {
  console.log(`
Cash Data Backfill Script

Usage:
  tsx backfill-cash-data.ts [options]

Options:
  --dry-run              Preview changes without committing (default)
  --commit               Execute backfill and commit changes
  --start-date=YYYY-MM-DD   Only process bookings from this date
  --end-date=YYYY-MM-DD     Only process bookings up to this date
  --batch-size=N            Process N bookings at a time (default: 100)
  --help, -h              Show this help message

Examples:
  # Preview what will be backfilled
  tsx backfill-cash-data.ts --dry-run

  # Backfill all historical data
  tsx backfill-cash-data.ts --commit

  # Backfill only data from January 2025
  tsx backfill-cash-data.ts --start-date=2025-01-01 --end-date=2025-01-31 --commit

Safety:
  - Always run with --dry-run first to preview changes
  - Test in staging environment before production
  - Script is idempotent - safe to re-run
  - Existing transactions for a booking are skipped
  `);
}

/**
 * Main execution
 */
async function main() {
  const options = parseArgs();
  
  try {
    const stats = await backfillCashData(options);
    
    if (stats.errors.length > 0) {
      console.error("\n❌ Backfill completed with errors");
      process.exit(1);
    }
    
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Fatal error during backfill:");
    console.error(error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

export { backfillCashData, parseArgs };
