# Implementation Plan

This document outlines the step-by-step implementation tasks for building the real-time Google Calendar synchronization with WhatsApp automation feature. Each task builds incrementally on previous work, with all code integrated into the existing system.

## Task List

- [x] 1. Database Schema Setup



  - Create migration scripts for new tables and columns
  - Add `calendar_watch_channels` table with indexes
  - Add `google_event_id` column to `bookings` table with unique constraint
  - Add `calendar_sync_logs` table for audit trail
  - Test migrations on both PostgreSQL and SQLite





  - _Requirements: 2.5, 8.1, 8.2, 8.3, 8.4, 8.5_

- [ ] 2. Extend Storage Module with Watch Channel Operations
- [ ] 2.1 Add watch channel database methods
  - Implement `getActiveWatchChannel()` to retrieve current active channel
  - Implement `saveWatchChannel()` to persist new channel data


  - Implement `updateSyncToken()` to store incremental sync tokens
  - Implement `deleteWatchChannel()` to remove expired channels
  - Add TypeScript interfaces for WatchChannel and WatchStatus
  - _Requirements: 2.5, 3.4_



- [-] 2.2 Add event tracking database methods



  - Implement `getBookingByGoogleEventId()` for duplicate detection
  - Implement `markEventProcessed()` to link events to bookings
  - Add index on `google_event_id` for fast lookups
  - _Requirements: 6.9, 8.3_

- [ ] 2.3 Add sync logging database methods
  - Implement `logSyncOperation()` to record sync events

  - Implement `getRecentSyncLogs()` for admin monitoring
  - Add TypeScript interface for SyncLog
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7_

- [x] 3. Implement OAuth Manager Module
- [x] 3.1 Create OAuth manager with token management
  - Create `server/google-oauth-manager.ts` file
  - Implement `getAuthenticatedClient()` to return OAuth2 client with valid tokens
  - Implement `refreshTokenIfNeeded()` to check expiry and refresh automatically
  - Implement `storeTokens()` to persist tokens to database
  - Add automatic token refresh on API calls
  - Handle token refresh errors gracefully
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 3.2 Integrate OAuth manager with existing Google module


  - Update `server/google.ts` to use OAuth manager
  - Replace direct token storage calls with OAuth manager methods
  - Ensure backward compatibility with existing calendar sync
  - _Requirements: 1.1, 1.2, 1.3_

- [-] 4. Implement Watch Manager Module

- [x] 4.1 Create watch channel lifecycle management


  - Create `server/calendar-watch-manager.ts` file
  - Implement `initializeWatch()` to create watch channel on startup
  - Generate unique channel ID using timestamp and random string
  - Register webhook URL with Google Calendar API
  - Store channel metadata in database
  - Handle HTTPS validation for webhook URL
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

- [ ] 4.2 Implement watch channel renewal logic
  - Implement `renewWatch()` to stop old channel and create new one
  - Implement `scheduleRenewal()` to set up automatic renewal timer
  - Schedule renewal 1 hour before expiration
  - Update database with new channel information
  - _Requirements: 2.7, 3.1, 3.2_

- [ ] 4.3 Implement watch channel cleanup
  - Implement `stopWatch()` to gracefully terminate channel
  - Add cleanup handlers for SIGINT and SIGTERM signals
  - Ensure channel is stopped on server shutdown
  - _Requirements: 3.3_

- [ ] 4.4 Add watch status monitoring
  - Implement `getWatchStatus()` to check current channel state
  - Return active status, expiration time, and time until expiration
  - _Requirements: 3.4_

- [ ] 5. Implement Webhook Handler Module
- [ ] 5.1 Create webhook endpoint and validation
  - Create `server/calendar-webhook-handler.ts` file
  - Implement POST `/api/calendar/webhook` endpoint
  - Validate X-Goog-Channel-ID and X-Goog-Resource-ID headers
  - Respond with HTTP 200 within 3 seconds
  - _Requirements: 4.1, 4.2, 4.3_

- [ ] 5.2 Implement incremental event sync
  - Implement `fetchChangedEvents()` using events.list() with syncToken
  - Retrieve only changed events since last sync
  - Store nextSyncToken in database after processing
  - Handle first sync without syncToken (fetch last 1 hour)
  - Use singleEvents: true for recurring events
  - _Requirements: 4.4, 5.1, 5.2, 5.3, 5.4, 5.5_

- [ ] 5.3 Implement asynchronous event processing
  - Implement `processEventsAsync()` to queue events for background processing
  - Process events after responding to Google
  - Handle processing errors without affecting webhook response
  - _Requirements: 4.5_

- [ ] 6. Implement Event Processor Module
- [ ] 6.1 Create event parsing and booking creation
  - Create `server/calendar-event-processor.ts` file
  - Implement `processEvent()` as main processing pipeline
  - Reuse existing `parseEventToBooking()` function from calendar-sync.ts
  - Extract theatre_name, customer_name, guests, phone_number, amounts
  - Compute booking_date and time_slot from event times
  - _Requirements: 6.1, 6.2, 6.3_

- [ ] 6.2 Implement duplicate detection and handling
  - Check for duplicate by google_event_id first
  - Check for duplicate by phone + date + slot if no event ID match
  - Skip update if booking is_locked is true
  - Update existing booking if is_locked is false
  - Create new booking if no duplicate found
  - Set created_by to NULL for system-generated bookings
  - _Requirements: 6.4, 6.5, 6.6, 6.7, 6.8, 6.9_

- [ ] 6.3 Integrate event processor with webhook handler
  - Call event processor from webhook handler
  - Pass parsed events to processor
  - Handle processing errors gracefully
  - Log successful and failed processing
  - _Requirements: 6.1, 6.2_

- [ ] 7. Implement WhatsApp Service Module
- [ ] 7.1 Create WhatsApp message service
  - Create `server/whatsapp-service.ts` file
  - Implement `sendBookingConfirmation()` as main entry point
  - Implement `formatPhoneNumber()` to add +91 prefix for 10-digit numbers
  - Implement `constructMessage()` to build message from booking data
  - Include customer_name, booking_date, time_slot, theatre_name, guests, total_amount
  - _Requirements: 7.1, 7.2, 7.3_

- [ ] 7.2 Integrate with TurboDev API
  - Make POST request to TURBODEV_API_URL
  - Include Authorization header with Bearer token
  - Set 10-second timeout for API requests
  - Handle API failures gracefully without failing booking creation
  - Log successful delivery with message ID
  - _Requirements: 7.4, 7.5, 7.6, 7.7, 7.8_

- [ ] 7.3 Integrate WhatsApp service with event processor
  - Trigger WhatsApp message after successful booking creation
  - Pass booking data to WhatsApp service
  - Log WhatsApp delivery status
  - Continue even if WhatsApp fails
  - _Requirements: 7.1, 7.7_

- [ ] 8. Implement Admin API Endpoints
- [ ] 8.1 Create watch status endpoint
  - Implement GET `/api/admin/calendar/watch/status`
  - Return channel status, expiration, and sync token
  - Require authentication (admin role)
  - _Requirements: 12.1, 12.6_

- [ ] 8.2 Create watch control endpoints
  - Implement POST `/api/admin/calendar/watch/renew` for manual renewal
  - Implement POST `/api/admin/calendar/watch/stop` to stop channel
  - Implement POST `/api/admin/calendar/watch/start` to start new channel
  - Require authentication for all endpoints
  - Return JSON responses with status and message
  - _Requirements: 12.2, 12.3, 12.4, 12.6, 12.7_

- [ ] 8.3 Create sync logs endpoint
  - Implement GET `/api/admin/calendar/sync/logs`
  - Support query parameters: limit, status
  - Return recent sync operation logs
  - Require authentication
  - _Requirements: 12.5, 12.6, 12.7_

- [ ] 9. Integrate with Server Startup
- [ ] 9.1 Initialize watch channel on server startup
  - Update `server/index.ts` to call watch manager initialization
  - Check if watch is enabled in configuration
  - Log initialization success or failure
  - Continue server startup even if watch fails
  - _Requirements: 2.1, 2.6, 2.7_

- [ ] 9.2 Add graceful shutdown handlers
  - Register SIGINT and SIGTERM handlers
  - Call watch manager cleanup on shutdown
  - Ensure channel is stopped before process exits
  - _Requirements: 3.3_

- [ ] 10. Add Configuration and Environment Variables
- [ ] 10.1 Document required environment variables
  - Update .env.template with new variables
  - Add TURBODEV_API_URL and TURBODEV_API_TOKEN
  - Add CALENDAR_WATCH_ENABLED flag
  - Add CALENDAR_SYNC_WINDOW_DAYS setting
  - Document BASE_URL HTTPS requirement
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

- [ ] 10.2 Add configuration validation
  - Validate BASE_URL uses HTTPS before enabling watch
  - Validate required environment variables are present
  - Log warnings for missing optional variables
  - Disable features if required variables are missing
  - _Requirements: 9.6, 9.7_

- [ ] 11. Implement Error Handling and Logging
- [ ] 11.1 Add comprehensive error handling
  - Wrap all async operations in try-catch blocks
  - Use parameterized SQL queries to prevent injection
  - Implement retry logic with exponential backoff
  - Log errors with full context and stack traces
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8_

- [ ] 11.2 Implement structured logging
  - Use consistent log format with timestamps and levels
  - Include correlation IDs for tracing
  - Log all key operations (watch creation, webhook received, booking created, WhatsApp sent)
  - Sanitize sensitive data in logs
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6_

- [ ] 12. Add Security Measures
- [ ] 12.1 Implement webhook request validation
  - Validate channel ID and resource ID match active channel
  - Reject requests with invalid headers
  - Add rate limiting to webhook endpoint
  - _Requirements: 15.2, 15.3_

- [ ] 12.2 Implement token encryption
  - Encrypt OAuth tokens before storing in database
  - Decrypt tokens when retrieving from database
  - Use environment variable for encryption key
  - _Requirements: 15.1_

- [ ] 12.3 Add input sanitization
  - Validate and sanitize all input data
  - Prevent SQL injection with parameterized queries
  - Sanitize phone numbers before logging
  - _Requirements: 15.4, 15.5, 15.6, 15.7_

- [ ] 13. Create Test Endpoints (Development Only)
- [ ] 13.1 Create webhook simulation endpoint
  - Implement POST `/api/test/calendar/webhook`
  - Simulate Google Calendar notification
  - Only enable in development environment
  - _Requirements: 13.1, 13.4_

- [ ] 13.2 Create WhatsApp test endpoint
  - Implement POST `/api/test/whatsapp/send`
  - Test WhatsApp message delivery
  - Only enable in development environment
  - _Requirements: 13.2, 13.4_

- [ ] 14. Documentation and Deployment Preparation
- [ ] 14.1 Create deployment documentation
  - Document environment variable setup
  - Document database migration steps
  - Document verification steps
  - Create rollback plan
  - _Requirements: 9.1, 9.2, 9.3_

- [ ] 14.2 Create monitoring and alerting guide
  - Document key metrics to monitor
  - Document alerting rules
  - Create troubleshooting runbook
  - _Requirements: 11.7_

- [ ] 15. Final Integration and Testing
- [ ] 15.1 End-to-end integration testing
  - Test complete flow: calendar event → webhook → booking → WhatsApp
  - Test duplicate detection
  - Test locked booking skip
  - Test watch channel renewal
  - Test error recovery scenarios
  - _Requirements: All requirements_

- [ ] 15.2 Performance testing
  - Test webhook response time (< 3 seconds)
  - Test concurrent event processing
  - Test database query performance
  - Optimize slow queries
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_

- [ ] 15.3 Security testing
  - Test webhook validation
  - Test token encryption
  - Test input sanitization
  - Test rate limiting
  - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6, 15.7_

- [ ] 15.4 Production deployment
  - Run database migrations
  - Deploy code to production
  - Verify watch channel initialization
  - Monitor logs for errors
  - Test with real calendar events
  - _Requirements: All requirements_
