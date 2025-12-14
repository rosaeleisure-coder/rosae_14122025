# Real-Time Calendar Sync - Deployment Checklist

## Pre-Deployment

### 1. Environment Setup
- [ ] Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`
- [ ] Set `GOOGLE_REDIRECT_URI` to production URL
- [ ] Set `BASE_URL` to HTTPS production URL
- [ ] Set `TURBODEV_API_URL` and `TURBODEV_API_TOKEN`
- [ ] Set `DATABASE_URL` for PostgreSQL
- [ ] Set `SESSION_SECRET` for production
- [ ] Set `COOKIE_SECURE=true` for HTTPS
- [ ] Verify `CALENDAR_WATCH_ENABLED=true`
- [ ] Verify `WHATSAPP_ENABLED=true`

### 2. Database Migration
- [ ] Backup existing database
- [ ] Run PostgreSQL migration:
  ```bash
  psql $DATABASE_URL < server/migrations/001_add_calendar_watch_tables.sql
  ```
- [ ] Verify tables created:
  - `calendar_watch_channels`
  - `calendar_sync_logs`
- [ ] Verify `bookings` table has `google_event_id` column
- [ ] Verify indexes created

### 3. Google OAuth
- [ ] Complete OAuth flow to get tokens
- [ ] Verify tokens stored in `google_tokens` table
- [ ] Test token refresh works
- [ ] Verify Calendar API access

### 4. Code Deployment
- [ ] Build application: `npm run build`
- [ ] Run tests (if available)
- [ ] Deploy to production server
- [ ] Start application: `npm start`

## Post-Deployment Verification

### 5. Watch Channel Initialization
- [ ] Check server logs for: "✅ Google Calendar watch initialized successfully"
- [ ] If failed, check: "⚠️ Calendar watch requires HTTPS webhook URL"
- [ ] Verify watch status:
  ```bash
  curl https://yourdomain.com/api/admin/calendar/watch/status
  ```
- [ ] Confirm `isActive: true` and expiration time

### 6. Webhook Endpoint
- [ ] Verify webhook URL is accessible from internet:
  ```bash
  curl -X POST https://yourdomain.com/api/calendar/webhook \
    -H "X-Goog-Channel-ID: test" \
    -H "X-Goog-Resource-ID: test"
  ```
- [ ] Should return 404 (unknown channel) or 200 (if channel exists)
- [ ] Check firewall allows incoming HTTPS traffic

### 7. End-to-End Test
- [ ] Create test event in Google Calendar:
  - Summary: `Screen-1 - 2 guests`
  - Description: `Booking: Test User\nPaid: 500\n9876543210`
  - Time: Future date/time
- [ ] Wait 1-3 seconds
- [ ] Check dashboard for new booking
- [ ] Verify booking has `google_event_id` populated
- [ ] Check WhatsApp message sent (check logs)
- [ ] Verify sync logs created:
  ```bash
  curl https://yourdomain.com/api/admin/calendar/sync/logs
  ```

### 8. WhatsApp Integration
- [ ] Test WhatsApp service:
  ```bash
  curl -X POST https://yourdomain.com/api/test/whatsapp/send \
    -H "Content-Type: application/json" \
    -d '{"phoneNumber": "9876543210"}'
  ```
- [ ] Verify message received on phone
- [ ] Check message formatting is correct
- [ ] Test with different phone number formats

### 9. Error Handling
- [ ] Create invalid event (no theater name)
- [ ] Verify event skipped (check logs)
- [ ] Create event with locked booking
- [ ] Verify booking not updated
- [ ] Test with invalid phone number
- [ ] Verify booking skipped

### 10. Admin API
- [ ] Test watch status endpoint (authenticated)
- [ ] Test sync logs endpoint (authenticated)
- [ ] Test watch renewal endpoint
- [ ] Verify authentication required

## Monitoring Setup

### 11. Logging
- [ ] Set up log aggregation (e.g., CloudWatch, Datadog)
- [ ] Monitor for errors in sync operations
- [ ] Track webhook response times
- [ ] Monitor WhatsApp delivery success rate

### 12. Alerts
- [ ] Alert if watch channel expires without renewal
- [ ] Alert if webhook response time > 5 seconds
- [ ] Alert if event processing fails > 5 times/hour
- [ ] Alert if WhatsApp delivery fails > 10 times/hour
- [ ] Alert if no events processed in 24 hours (if expected)

### 13. Database
- [ ] Set up automated backups
- [ ] Monitor database size (sync logs grow over time)
- [ ] Schedule log cleanup (run monthly):
  ```bash
  curl -X DELETE https://yourdomain.com/api/admin/calendar/sync/logs/cleanup?days=30
  ```

## Performance Verification

### 14. Load Testing
- [ ] Create multiple events simultaneously
- [ ] Verify all processed correctly
- [ ] Check webhook response times < 3 seconds
- [ ] Monitor database query performance
- [ ] Check memory usage stable

### 15. Sync Token Management
- [ ] Verify sync token stored after first sync
- [ ] Verify incremental sync uses sync token
- [ ] Test sync token expiry handling (410 error)
- [ ] Verify full sync performed if token invalid

## Rollback Plan

### 16. Rollback Preparation
- [ ] Document current watch channel ID
- [ ] Backup database before migration
- [ ] Keep previous deployment ready
- [ ] Document rollback steps:
  1. Stop watch channel
  2. Revert code deployment
  3. Rollback database migration (if needed)
  4. Restart application

### 17. Rollback Execution (if needed)
- [ ] Stop watch channel:
  ```bash
  curl -X POST https://yourdomain.com/api/admin/calendar/watch/stop
  ```
- [ ] Deploy previous version
- [ ] Rollback database:
  ```sql
  DROP TABLE IF EXISTS calendar_sync_logs CASCADE;
  DROP TABLE IF EXISTS calendar_watch_channels CASCADE;
  ALTER TABLE bookings DROP COLUMN IF EXISTS google_event_id;
  ```
- [ ] Restart application
- [ ] Verify manual sync still works

## Documentation

### 18. Team Training
- [ ] Document how to check watch status
- [ ] Document how to manually renew watch
- [ ] Document how to view sync logs
- [ ] Document how to test WhatsApp
- [ ] Document troubleshooting steps

### 19. Runbook
- [ ] Create incident response runbook
- [ ] Document common issues and solutions
- [ ] Document escalation procedures
- [ ] Document contact information

## Final Checks

### 20. Production Validation
- [ ] All environment variables set correctly
- [ ] HTTPS working properly
- [ ] Watch channel active and receiving notifications
- [ ] Bookings created automatically
- [ ] WhatsApp messages sent successfully
- [ ] Sync logs populated
- [ ] Admin API accessible
- [ ] Error handling working
- [ ] Performance acceptable
- [ ] Monitoring active
- [ ] Team trained
- [ ] Documentation complete

## Sign-Off

- [ ] Development Team Lead: _________________ Date: _______
- [ ] QA Team Lead: _________________ Date: _______
- [ ] DevOps Lead: _________________ Date: _______
- [ ] Product Owner: _________________ Date: _______

---

## Quick Reference

### Useful Commands

```bash
# Check watch status
curl https://yourdomain.com/api/admin/calendar/watch/status

# View sync logs
curl https://yourdomain.com/api/admin/calendar/sync/logs

# Renew watch channel
curl -X POST https://yourdomain.com/api/admin/calendar/watch/renew

# Stop watch channel
curl -X POST https://yourdomain.com/api/admin/calendar/watch/stop

# Start watch channel
curl -X POST https://yourdomain.com/api/admin/calendar/watch/start

# Test WhatsApp
curl -X POST https://yourdomain.com/api/test/whatsapp/send \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber": "9876543210"}'

# Clean up old logs
curl -X DELETE https://yourdomain.com/api/admin/calendar/sync/logs/cleanup?days=30
```

### Troubleshooting

**Issue**: Watch channel not initialized
- Check BASE_URL is HTTPS
- Check Google OAuth tokens exist
- Check Calendar API enabled
- Check logs for specific error

**Issue**: Webhook not receiving notifications
- Check BASE_URL accessible from internet
- Check firewall allows HTTPS traffic
- Check watch channel is active
- Check Google Calendar API quota

**Issue**: Bookings not created
- Check sync logs for errors
- Check event format matches expected
- Check theater names in configuration
- Check phone number format

**Issue**: WhatsApp not sent
- Check TURBODEV_API_URL and TOKEN set
- Check phone number format
- Check TurboDev API status
- Check logs for specific error

---

**Deployment Date**: _______________
**Deployed By**: _______________
**Status**: ☐ Success ☐ Partial ☐ Rollback
