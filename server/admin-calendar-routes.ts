/**
 * Admin Calendar Routes
 * 
 * API endpoints for managing calendar watch channels and viewing sync logs.
 */

import { Express, Request, Response } from 'express';
import { isAuthenticated } from './devAuth';
import { storage } from './storage';
import { watchManager, getWatchChannelStatus } from './calendar-watch-manager';
import { testWhatsAppService } from './whatsapp-service';

/**
 * Register admin calendar routes
 */
export function registerAdminCalendarRoutes(app: Express): void {
  
  // ============================================================================
  // Watch Channel Management
  // ============================================================================

  /**
   * GET /api/admin/calendar/watch/status
   * Get current watch channel status
   */
  app.get('/api/admin/calendar/watch/status', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const status = await getWatchChannelStatus();
      
      res.json({
        success: true,
        ...status,
      });
    } catch (error: any) {
      console.error('Error getting watch status:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get watch status',
        error: error.message,
      });
    }
  });

  /**
   * POST /api/admin/calendar/watch/start
   * Start a new watch channel
   */
  app.post('/api/admin/calendar/watch/start', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { calendarId } = req.body;
      
      const success = await watchManager.setup(calendarId || 'primary');
      
      if (success) {
        const status = await getWatchChannelStatus();
        
        res.json({
          success: true,
          message: 'Watch channel started successfully',
          ...status,
        });
      } else {
        res.status(500).json({
          success: false,
          message: 'Failed to start watch channel',
        });
      }
    } catch (error: any) {
      console.error('Error starting watch:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to start watch channel',
        error: error.message,
      });
    }
  });

  /**
   * POST /api/admin/calendar/watch/stop
   * Stop the current watch channel
   */
  app.post('/api/admin/calendar/watch/stop', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const success = await watchManager.stop();
      
      res.json({
        success,
        message: success ? 'Watch channel stopped successfully' : 'Failed to stop watch channel',
      });
    } catch (error: any) {
      console.error('Error stopping watch:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to stop watch channel',
        error: error.message,
      });
    }
  });

  /**
   * POST /api/admin/calendar/watch/renew
   * Manually renew the watch channel
   */
  app.post('/api/admin/calendar/watch/renew', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const success = await watchManager.renew();
      
      if (success) {
        const status = await getWatchChannelStatus();
        
        res.json({
          success: true,
          message: 'Watch channel renewed successfully',
          ...status,
        });
      } else {
        res.status(500).json({
          success: false,
          message: 'Failed to renew watch channel',
        });
      }
    } catch (error: any) {
      console.error('Error renewing watch:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to renew watch channel',
        error: error.message,
      });
    }
  });

  // ============================================================================
  // Sync Logs
  // ============================================================================

  /**
   * GET /api/admin/calendar/sync/logs
   * Get recent sync operation logs
   */
  app.get('/api/admin/calendar/sync/logs', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const status = req.query.status as 'success' | 'error' | 'warning' | undefined;
      
      const logs = await storage.getRecentSyncLogs(limit, status);
      
      res.json({
        success: true,
        logs,
        total: logs.length,
      });
    } catch (error: any) {
      console.error('Error getting sync logs:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get sync logs',
        error: error.message,
      });
    }
  });

  /**
   * GET /api/admin/calendar/sync/logs/:eventId
   * Get sync logs for a specific event
   */
  app.get('/api/admin/calendar/sync/logs/event/:eventId', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { eventId } = req.params;
      
      const logs = await storage.getSyncLogsByEventId(eventId);
      
      res.json({
        success: true,
        logs,
        total: logs.length,
      });
    } catch (error: any) {
      console.error('Error getting event logs:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get event logs',
        error: error.message,
      });
    }
  });

  /**
   * GET /api/admin/calendar/sync/logs/booking/:bookingId
   * Get sync logs for a specific booking
   */
  app.get('/api/admin/calendar/sync/logs/booking/:bookingId', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { bookingId } = req.params;
      
      const logs = await storage.getSyncLogsByBookingId(bookingId);
      
      res.json({
        success: true,
        logs,
        total: logs.length,
      });
    } catch (error: any) {
      console.error('Error getting booking logs:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get booking logs',
        error: error.message,
      });
    }
  });

  /**
   * DELETE /api/admin/calendar/sync/logs/cleanup
   * Clean up old sync logs
   */
  app.delete('/api/admin/calendar/sync/logs/cleanup', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const daysToKeep = parseInt(req.query.days as string) || 30;
      
      await storage.cleanupOldSyncLogs(daysToKeep);
      
      res.json({
        success: true,
        message: `Cleaned up logs older than ${daysToKeep} days`,
      });
    } catch (error: any) {
      console.error('Error cleaning up logs:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to clean up logs',
        error: error.message,
      });
    }
  });

  // ============================================================================
  // Test Endpoints (Development Only)
  // ============================================================================

  /**
   * POST /api/test/whatsapp/send
   * Test WhatsApp message delivery
   */
  if (process.env.NODE_ENV !== 'production') {
    app.post('/api/test/whatsapp/send', isAuthenticated, async (req: Request, res: Response) => {
      try {
        const { phoneNumber, bookingId } = req.body;
        
        if (!phoneNumber) {
          return res.status(400).json({
            success: false,
            message: 'Phone number is required',
          });
        }
        
        const result = await testWhatsAppService(phoneNumber, bookingId);
        
        res.json(result);
      } catch (error: any) {
        console.error('Error testing WhatsApp:', error);
        res.status(500).json({
          success: false,
          message: 'Failed to test WhatsApp',
          error: error.message,
        });
      }
    });
  }
}
