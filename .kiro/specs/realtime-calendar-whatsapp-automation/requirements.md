# Requirements Document

## Introduction

This document specifies the requirements for implementing a real-time Google Calendar synchronization system with automated WhatsApp messaging for the Rosae Theatre Management System. The system will automatically detect new calendar events, sync them to the dashboard, and trigger WhatsApp notifications to customers without manual intervention.

## Glossary

- **System**: The Rosae Theatre Management System (Node.js + Express + PostgreSQL backend)
- **Calendar Watch**: Google Calendar Push Notification mechanism using the events.watch() API
- **Webhook Endpoint**: HTTP endpoint that receives real-time notifications from Google Calendar
- **Sync Token**: Google Calendar incremental sync token for efficient delta updates
- **Watch Channel**: A subscription to Google Calendar events with unique channel ID and resource ID
- **TurboDev**: WhatsApp automation platform used for sending automated messages
- **Booking**: A theatre reservation record stored in the PostgreSQL database
- **Dashboard**: The web-based management interface displaying all bookings
- **OAuth Token**: Google OAuth2 access and refresh tokens stored in the database

## Requirements

### Requirement 1: Google OAuth Token Management

**User Story:** As a system administrator, I want the system to securely manage Google OAuth tokens, so that the application can access Google Calendar API without manual re-authentication.

#### Acceptance Criteria

1. WHEN the system starts, THE System SHALL retrieve stored OAuth tokens from the PostgreSQL google_tokens table
2. IF stored tokens are expired, THEN THE System SHALL automatically refresh the access token using the refresh token
3. WHEN tokens are refreshed, THE System SHALL update the google_tokens table with new token values
4. THE System SHALL store access_token, refresh_token, expiry_date, token_type, and scope in the google_tokens table
5. IF no valid tokens exist, THEN THE System SHALL log an error and disable calendar watch functionality

### Requirement 2: Calendar Watch Channel Initialization

**User Story:** As a system operator, I want the system to automatically establish a watch channel with Google Calendar on startup, so that real-time event notifications are enabled without manual setup.

#### Acceptance Criteria

1. WHEN the server starts, THE System SHALL call the Google Calendar events.watch() API to create a watch channel
2. THE System SHALL generate a unique channel ID using timestamp and random string
3. THE System SHALL register the webhook URL as https://[BASE_URL]/api/calendar/webhook
4. THE System SHALL set watch channel expiration to 24 hours from creation time
5. THE System SHALL store channel_id, resource_id, calendar_id, expiration, and created_at in a calendar_watch_channels table
6. IF watch channel creation fails due to non-HTTPS URL in development, THEN THE System SHALL log a warning and skip watch setup
7. THE System SHALL schedule automatic renewal 1 hour before expiration

### Requirement 3: Watch Channel Renewal and Lifecycle Management

**User Story:** As a system operator, I want the watch channel to automatically renew before expiration, so that real-time sync continues without interruption.

#### Acceptance Criteria

1. WHEN watch channel expiration is within 1 hour, THE System SHALL stop the existing channel and create a new watch channel
2. THE System SHALL update the calendar_watch_channels table with new channel information
3. WHEN the server shuts down gracefully, THE System SHALL call channels.stop() to clean up the watch channel
4. THE System SHALL provide an admin API endpoint to manually check watch channel status
5. THE System SHALL provide an admin API endpoint to manually renew the watch channel

### Requirement 4: Webhook Endpoint for Calendar Notifications

**User Story:** As the system, I want to receive real-time notifications from Google Calendar when events are created or modified, so that I can immediately sync new bookings to the dashboard.

#### Acceptance Criteria

1. THE System SHALL expose a POST endpoint at /api/calendar/webhook
2. WHEN Google Calendar sends a notification, THE System SHALL validate the X-Goog-Channel-ID and X-Goog-Resource-ID headers
3. THE System SHALL respond with HTTP 200 status within 3 seconds to acknowledge receipt
4. IF the notification contains a sync token, THEN THE System SHALL store it for incremental sync
5. THE System SHALL process event changes asynchronously after responding to Google

### Requirement 5: Incremental Event Sync with Sync Tokens

**User Story:** As the system, I want to efficiently fetch only changed events using sync tokens, so that webhook processing is fast and doesn't overload the database.

#### Acceptance Criteria

1. WHEN the webhook is triggered, THE System SHALL call events.list() with the stored syncToken parameter
2. THE System SHALL retrieve only events that were created, updated, or deleted since the last sync
3. WHEN events.list() returns a nextSyncToken, THE System SHALL store it in the calendar_watch_channels table
4. IF no syncToken exists (first sync), THEN THE System SHALL fetch events from the current time minus 1 hour
5. THE System SHALL use singleEvents: true to expand recurring events into individual instances

### Requirement 6: Event Parsing and Booking Creation

**User Story:** As the system, I want to parse calendar event data and create booking records, so that new reservations appear in the dashboard automatically.

#### Acceptance Criteria

1. WHEN a new calendar event is detected, THE System SHALL parse the event summary and description using the existing parseEventToBooking() function
2. THE System SHALL extract theatre_name, customer_name, guests, phone_number, cash_amount, upi_amount, and total_amount from event data
3. THE System SHALL compute booking_date and time_slot from event start and end times
4. THE System SHALL check for duplicate bookings using phone_number + booking_date + time_slot
5. IF a duplicate booking exists and is_locked is false, THEN THE System SHALL update the existing booking
6. IF a duplicate booking exists and is_locked is true, THEN THE System SHALL skip the update and log a message
7. IF no duplicate exists, THEN THE System SHALL insert a new booking record into the bookings table
8. THE System SHALL set created_by to NULL for system-generated bookings
9. THE System SHALL store the Google event ID in a google_event_id column to prevent duplicate processing

### Requirement 7: WhatsApp Message Automation via TurboDev

**User Story:** As a customer, I want to receive an automated WhatsApp confirmation message immediately after my booking is created, so that I have instant confirmation of my reservation.

#### Acceptance Criteria

1. WHEN a new booking is successfully created from a calendar event, THE System SHALL trigger a WhatsApp message
2. THE System SHALL format the phone number with +91 country code if it contains exactly 10 digits
3. THE System SHALL construct a message containing customer_name, booking_date, time_slot, theatre_name, guests, and total_amount
4. THE System SHALL make a POST request to the TurboDev API endpoint specified in TURBODEV_API_URL environment variable
5. THE System SHALL include the Authorization header with Bearer token from TURBODEV_API_TOKEN environment variable
6. THE System SHALL set a 10-second timeout for the TurboDev API request
7. IF the TurboDev API request fails, THEN THE System SHALL log the error but not fail the booking creation
8. THE System SHALL log successful WhatsApp message delivery with the returned message ID

### Requirement 8: Database Schema Extensions

**User Story:** As a developer, I want the database schema to support calendar watch channels and event tracking, so that the system can maintain state across restarts.

#### Acceptance Criteria

1. THE System SHALL create a calendar_watch_channels table with columns: id, channel_id, resource_id, calendar_id, expiration, sync_token, created_at, updated_at
2. THE System SHALL add a google_event_id column to the bookings table with UNIQUE constraint
3. THE System SHALL create an index on bookings(google_event_id) for fast duplicate detection
4. THE System SHALL support both PostgreSQL and SQLite database backends
5. THE System SHALL provide SQL migration scripts for adding new columns and tables

### Requirement 9: Configuration and Environment Variables

**User Story:** As a system administrator, I want to configure the real-time sync behavior through environment variables, so that I can customize the system for different deployment environments.

#### Acceptance Criteria

1. THE System SHALL read GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI for OAuth configuration
2. THE System SHALL read BASE_URL or VERCEL_URL for constructing the webhook URL
3. THE System SHALL read TURBODEV_API_URL and TURBODEV_API_TOKEN for WhatsApp integration
4. THE System SHALL read CALENDAR_WATCH_ENABLED (default: true) to enable or disable watch functionality
5. THE System SHALL read CALENDAR_SYNC_WINDOW_DAYS (default: 30) for the sync time window
6. THE System SHALL validate that BASE_URL uses HTTPS protocol before enabling watch channels
7. IF required environment variables are missing, THEN THE System SHALL log warnings and disable affected features

### Requirement 10: Error Handling and Resilience

**User Story:** As a system operator, I want the system to handle errors gracefully and retry failed operations, so that temporary issues don't cause permanent data loss.

#### Acceptance Criteria

1. WHEN a webhook processing error occurs, THE System SHALL log the error with full context and stack trace
2. THE System SHALL respond with HTTP 200 to Google even if processing fails, to prevent webhook retries
3. WHEN TurboDev API is unavailable, THE System SHALL log the error but complete the booking creation
4. WHEN token refresh fails, THE System SHALL log the error and attempt refresh on the next API call
5. WHEN watch channel renewal fails, THE System SHALL retry after 5 minutes
6. THE System SHALL use try-catch blocks around all async operations
7. THE System SHALL use parameterized SQL queries to prevent SQL injection
8. WHEN database connection fails, THE System SHALL log the error and return HTTP 500 to the webhook caller

### Requirement 11: Logging and Monitoring

**User Story:** As a system operator, I want comprehensive logging of all real-time sync operations, so that I can troubleshoot issues and monitor system health.

#### Acceptance Criteria

1. WHEN a watch channel is created, THE System SHALL log the channel_id, resource_id, and expiration timestamp
2. WHEN a webhook notification is received, THE System SHALL log the channel_id, resource_id, and message_number
3. WHEN a booking is created from a calendar event, THE System SHALL log the booking ID, customer name, and event ID
4. WHEN a WhatsApp message is sent, THE System SHALL log the phone number, message ID, and delivery status
5. WHEN an error occurs, THE System SHALL log the error message, stack trace, and relevant context
6. THE System SHALL use structured logging with timestamps and log levels (INFO, WARN, ERROR)
7. THE System SHALL provide an admin API endpoint to retrieve recent sync logs

### Requirement 12: Admin API Endpoints

**User Story:** As a system administrator, I want API endpoints to monitor and control the real-time sync system, so that I can troubleshoot issues and manually trigger operations.

#### Acceptance Criteria

1. THE System SHALL provide GET /api/admin/calendar/watch/status to check watch channel status
2. THE System SHALL provide POST /api/admin/calendar/watch/renew to manually renew the watch channel
3. THE System SHALL provide POST /api/admin/calendar/watch/stop to stop the watch channel
4. THE System SHALL provide POST /api/admin/calendar/watch/start to start a new watch channel
5. THE System SHALL provide GET /api/admin/calendar/sync/logs to retrieve recent sync operation logs
6. THE System SHALL require authentication for all admin endpoints
7. THE System SHALL return JSON responses with status, message, and relevant data

### Requirement 13: Testing and Validation

**User Story:** As a developer, I want to test the real-time sync system in development, so that I can verify functionality before deploying to production.

#### Acceptance Criteria

1. THE System SHALL provide a test endpoint POST /api/test/calendar/webhook to simulate Google Calendar notifications
2. THE System SHALL provide a test endpoint POST /api/test/whatsapp/send to test WhatsApp message delivery
3. THE System SHALL support ngrok or similar tunneling tools for local webhook testing
4. THE System SHALL log detailed debug information when NODE_ENV is set to development
5. THE System SHALL provide a script to manually trigger a full calendar sync for comparison

### Requirement 14: Performance and Scalability

**User Story:** As a system operator, I want the real-time sync system to handle high event volumes efficiently, so that the system remains responsive under load.

#### Acceptance Criteria

1. WHEN a webhook is received, THE System SHALL respond within 3 seconds
2. THE System SHALL process webhook notifications asynchronously using background jobs
3. THE System SHALL limit events.list() API calls to a maximum of 2500 events per request
4. THE System SHALL use database connection pooling for concurrent operations
5. THE System SHALL cache theatre configuration to avoid repeated database queries

### Requirement 15: Security and Data Privacy

**User Story:** As a system administrator, I want the real-time sync system to protect sensitive data, so that customer information remains secure.

#### Acceptance Criteria

1. THE System SHALL store OAuth tokens encrypted in the database
2. THE System SHALL validate webhook requests using channel ID and resource ID
3. THE System SHALL use HTTPS for all external API communications
4. THE System SHALL sanitize phone numbers before logging to prevent PII exposure
5. THE System SHALL not log customer names or booking details in production logs
6. THE System SHALL use environment variables for all API keys and secrets
7. THE System SHALL validate and sanitize all input data before database insertion
