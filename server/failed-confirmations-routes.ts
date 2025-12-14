/**
 * Failed Confirmations Routes
 * 
 * API endpoints for managing failed WhatsApp confirmations
 */

import type { Express, Request, Response } from 'express';
import { 
  getFailedConfirmations, 
  getFailedConfirmationsCount,
  retryConfirmation,
  retryAllFailedConfirmations
} from './confirmation-service';

function isAuthenticated(req: Request, res: Response, next: Function) {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ error: 'Unauthorized' });
}

export function registerFailedConfirmationsRoutes(app: Express) {
  /**
   * GET /api/failed-confirmations
   * Get all failed confirmations
   */
  app.get('/api/failed-confirmations', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const failed = await getFailedConfirmations();
      res.json({ success: true, data: failed });
    } catch (error: any) {
      console.error('Error getting failed confirmations:', error);
      res.status(500).json({ error: 'Failed to get failed confirmations' });
    }
  });

  /**
   * GET /api/failed-confirmations/count
   * Get count of failed confirmations
   */
  app.get('/api/failed-confirmations/count', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const count = await getFailedConfirmationsCount();
      res.json({ success: true, count });
    } catch (error: any) {
      console.error('Error getting failed confirmations count:', error);
      res.status(500).json({ error: 'Failed to get count' });
    }
  });

  /**
   * POST /api/failed-confirmations/:id/retry
   * Retry a single failed confirmation
   */
  app.post('/api/failed-confirmations/:id/retry', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const success = await retryConfirmation(id);
      
      if (success) {
        res.json({ success: true, message: 'Confirmation sent successfully' });
      } else {
        res.status(500).json({ success: false, error: 'Failed to send confirmation' });
      }
    } catch (error: any) {
      console.error('Error retrying confirmation:', error);
      res.status(500).json({ error: 'Failed to retry confirmation' });
    }
  });

  /**
   * POST /api/failed-confirmations/retry-all
   * Retry all failed confirmations
   */
  app.post('/api/failed-confirmations/retry-all', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const result = await retryAllFailedConfirmations();
      res.json({ 
        success: true, 
        message: `Retry complete: ${result.success} succeeded, ${result.failed} failed`,
        ...result 
      });
    } catch (error: any) {
      console.error('Error retrying all confirmations:', error);
      res.status(500).json({ error: 'Failed to retry confirmations' });
    }
  });

  console.log('✅ Failed Confirmations routes registered');
}
