import express from 'express';
import { generateDailyRevenueReport } from './jobs/daily-revenue-report';

const router = express.Router();

// Middleware to verify the request is coming from Google Cloud Scheduler
const validateWebhookSecret = (
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) => {
  const authHeader = req.headers['x-rosae-secret'];
  const expectedSecret = process.env.REMINDER_SECRET;

  if (!expectedSecret || authHeader === expectedSecret) {
    return next();
  }

  console.warn('Unauthorized webhook attempt', {
    ip: req.ip,
    headers: req.headers,
  });

  return res.status(401).json({ success: false, message: 'Unauthorized' });
};

/**
 * @route POST /api/revenue/daily-report
 * @description Trigger the daily revenue report (called by Google Cloud Scheduler)
 * @secure
 */
router.post('/daily-report', validateWebhookSecret, async (req, res) => {
  try {
    console.log('Received request to generate daily revenue report');
    const result = await generateDailyRevenueReport();
    
    if (result.success) {
      console.log('Daily revenue report generated successfully');
      return res.status(200).json({
        success: true,
        message: result.message,
        revenue: result.revenue,
      });
    } else {
      console.error('Failed to generate daily revenue report:', result.message);
      return res.status(500).json({
        success: false,
        message: result.message,
        errors: result.errors,
      });
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in daily revenue report route:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: errorMessage,
    });
  }
});

export default router;
