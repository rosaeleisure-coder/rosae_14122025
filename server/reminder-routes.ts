/**
 * Reminder Routes
 * 
 * HTTP endpoints for Google Cloud Scheduler to trigger WhatsApp reminders
 * Secured with X-ROSAE-SECRET header authentication
 */

import { Request, Response, Router } from 'express';
import { runDayBeforeReminders, runOneHourReminders, runHalfHourReminders } from './reminder-service';
import { db } from './db';
import { bookings } from '../shared/schema';
import { sql } from 'drizzle-orm';

const router = Router();

/**
 * Middleware to validate reminder secret
 */
function validateReminderSecret(req: Request, res: Response, next: Function) {
  const providedSecret = req.headers['x-rosae-secret'];
  const expectedSecret = process.env.REMINDER_SECRET;

  if (!expectedSecret) {
    console.error('❌ REMINDER_SECRET not configured in environment');
    return res.status(500).json({
      error: 'Server configuration error',
      message: 'Reminder secret not configured'
    });
  }

  if (providedSecret !== expectedSecret) {
    console.warn(`⚠️  Unauthorized reminder request from ${req.ip} with secret: ${providedSecret}`);
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid reminder secret'
    });
  }

  next();
}

/**
 * GET /api/reminders/debug-bookings
 * List all bookings to check dates
 */
router.get('/debug-bookings', async (req: Request, res: Response) => {
  try {
    const allBookings = await db
      .select({
        id: bookings.id,
        customerName: bookings.customerName,
        showDate: bookings.showDate,
        bookingDate: bookings.bookingDate,
        createdAt: bookings.createdAt
      })
      .from(bookings)
      .orderBy(sql`${bookings.showDate} DESC`)
      .limit(20);

    res.json(allBookings);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/reminders/day-before
 * 
 * Triggered by Cloud Scheduler daily at 12:00 PM Asia/Kolkata
 * Sends day-before reminders for tomorrow's bookings
 */
router.post('/day-before', validateReminderSecret, async (req: Request, res: Response) => {
  const startTime = Date.now();

  try {
    console.log('📅 Day-before reminder endpoint called');

    const result = await runDayBeforeReminders();

    const duration = Date.now() - startTime;

    const response = {
      success: result.success,
      type: 'day_before_reminder',
      processed: result.processed,
      failed: result.failed,
      duration_ms: duration,
      timestamp: new Date().toISOString(),
      errors: result.errors.length > 0 ? result.errors : undefined
    };

    console.log(`✅ Day-before reminders completed in ${duration}ms: ${result.processed} sent, ${result.failed} failed`);

    res.status(200).json(response);

  } catch (error: any) {
    const duration = Date.now() - startTime;

    console.error('❌ Error in day-before reminder endpoint:', error.message);

    res.status(500).json({
      success: false,
      type: 'day_before_reminder',
      processed: 0,
      failed: 0,
      duration_ms: duration,
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

/**
 * POST /api/reminders/one-hour
 * 
 * Triggered by Cloud Scheduler every 5 minutes
 * Sends 1-hour before reminders for bookings starting in 55-65 minutes
 */
router.post('/one-hour', validateReminderSecret, async (req: Request, res: Response) => {
  const startTime = Date.now();

  try {
    console.log('⏰ 1-hour reminder endpoint called');

    const result = await runOneHourReminders();

    const duration = Date.now() - startTime;

    const response = {
      success: result.success,
      type: 'one_hour_reminder',
      processed: result.processed,
      failed: result.failed,
      duration_ms: duration,
      timestamp: new Date().toISOString(),
      errors: result.errors.length > 0 ? result.errors : undefined
    };

    console.log(`✅ 1-hour reminders completed in ${duration}ms: ${result.processed} sent, ${result.failed} failed`);

    res.status(200).json(response);

  } catch (error: any) {
    const duration = Date.now() - startTime;

    console.error('❌ Error in 1-hour reminder endpoint:', error.message);

    res.status(500).json({
      success: false,
      type: 'one_hour_reminder',
      processed: 0,
      failed: 0,
      duration_ms: duration,
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

/**
 * POST /api/reminders/half-hour
 * 
 * Triggered by Cloud Scheduler every 5 minutes
 * Sends 30-minute before reminders for bookings starting in 25-35 minutes
 */
router.post('/half-hour', validateReminderSecret, async (req: Request, res: Response) => {
  const startTime = Date.now();

  try {
    console.log('⏰ 30-minute reminder endpoint called');

    const result = await runHalfHourReminders();

    const duration = Date.now() - startTime;

    const response = {
      success: result.success,
      type: 'half_hour_reminder',
      processed: result.processed,
      failed: result.failed,
      duration_ms: duration,
      timestamp: new Date().toISOString(),
      errors: result.errors.length > 0 ? result.errors : undefined
    };

    console.log(`✅ 30-minute reminders completed in ${duration}ms: ${result.processed} sent, ${result.failed} failed`);

    res.status(200).json(response);

  } catch (error: any) {
    const duration = Date.now() - startTime;

    console.error('❌ Error in 30-minute reminder endpoint:', error.message);

    res.status(500).json({
      success: false,
      type: 'half_hour_reminder',
      processed: 0,
      failed: 0,
      duration_ms: duration,
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

/**
 * GET /api/reminders/status
 * 
 * Health check endpoint for reminder system
 */
router.get('/status', validateReminderSecret, async (req: Request, res: Response) => {
  try {
    // Get reminder statistics
    const stats = await db
      .select({
        total_bookings: sql<number>`COUNT(*)`,
        confirmations_sent: sql<number>`SUM(CASE WHEN ${bookings.confirmationSent} = 1 THEN 1 ELSE 0 END)`,
        day_before_sent: sql<number>`SUM(CASE WHEN ${bookings.reminderDayBeforeSent} = 1 THEN 1 ELSE 0 END)`,
        one_hour_sent: sql<number>`SUM(CASE WHEN ${bookings.reminderOneHourSent} = 1 THEN 1 ELSE 0 END)`,
        half_hour_sent: sql<number>`SUM(CASE WHEN ${bookings.reminderHalfHourSent} = 1 THEN 1 ELSE 0 END)`,
        pending_confirmations: sql<number>`SUM(CASE WHEN ${bookings.confirmationSent} = 0 AND ${bookings.phoneNumber} IS NOT NULL AND ${bookings.phoneNumber} != '' THEN 1 ELSE 0 END)`,
      })
      .from(bookings);

    const response = {
      success: true,
      timestamp: new Date().toISOString(),
      reminder_system_status: 'active',
      statistics: stats[0],
      environment: {
        reminder_secret_configured: !!process.env.REMINDER_SECRET,
        turbodev_url_configured: !!process.env.TURBODEV_API_URL,
        confirmation_webhook_configured: !!process.env.CONFIRMATION_WEBHOOK_URL,
        day_before_webhook_configured: !!process.env.DAY_BEFORE_WEBHOOK_URL,
        one_hour_webhook_configured: !!process.env.ONE_HOUR_WEBHOOK_URL,
        half_hour_webhook_configured: !!process.env.HALF_HOUR_WEBHOOK_URL,
        timezone: 'Asia/Kolkata'
      }
    };

    res.status(200).json(response);

  } catch (error: any) {
    console.error('❌ Error in reminder status endpoint:', error.message);

    res.status(500).json({
      success: false,
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

export { router as reminderRoutes };
