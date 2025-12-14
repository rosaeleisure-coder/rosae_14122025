# Implementation Plan - WhatsApp Reminder System

## Task List

- [x] 1. Create database migration for reminder system


  - Create SQLite migration file with new columns for bookings table
  - Add reminder tracking boolean columns (confirmation_sent, reminder_day_before_sent, reminder_one_hour_sent, reminder_half_hour_sent)
  - Add booking_created_at timestamp column with default NOW()
  - Add show time columns (show_date, show_start_time, show_end_time)
  - Create indexes for performance optimization
  - Add data migration logic to populate show_date and show_start_time from existing bookingDate and timeSlot
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9_



- [x] 2. Update schema.ts with new booking fields

  - Add confirmation_sent boolean field with default false
  - Add reminder_day_before_sent boolean field with default false
  - Add reminder_one_hour_sent boolean field with default false
  - Add reminder_half_hour_sent boolean field with default false
  - Add booking_created_at timestamp field with default NOW()
  - Add show_date text field for date storage
  - Add show_start_time text field for time storage
  - Add show_end_time text field for time storage

  - Update TypeScript types to reflect new fields


  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8_

- [x] 3. Implement confirmation service

  - [x] 3.1 Create confirmation-service.ts file

    - Implement sendInitialConfirmation function that fetches booking and sends confirmation

    - Implement isConfirmationSent function to check confirmation status


    - Implement retryConfirmation function for manual retries
    - Add error handling for database and webhook failures
    - Add logging for confirmation operations
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 4. Implement reminder service core logic

  - [x] 4.1 Create reminder-service.ts file with helper functions

    - Implement time formatting function (formatTimeForDisplay)
    - Implement date formatting function (formatDateForDisplay)
    - Implement show_start_datetime calculation helper
    - Implement sendReminderWebhook function for TurboDev integration
    - Add 100ms delay between webhook calls to avoid rate limiting
    - _Requirements: 7.6, 10.1, 10.2, 10.3, 10.4_
  
  - [x] 4.2 Implement runDayBeforeReminders function

    - Calculate tomorrow's date in Asia/Kolkata timezone
    - Query bookings where show_date = tomorrow AND reminder_day_before_sent = FALSE
    - Filter for non-null phone numbers and future shows only
    - Construct day-before reminder message for each booking
    - Send to TurboDev webhook with type "day_before_reminder"
    - Update reminder_day_before_sent flag on success
    - Return ReminderResult with counts and errors
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_
  

  - [x] 4.3 Implement runOneHourReminders function

    - Calculate time window (now + 55 to now + 65 minutes)
    - Query bookings where show_start_datetime is in window AND reminder_one_hour_sent = FALSE
    - Filter for non-null phone numbers and future shows only
    - Construct 1-hour reminder message for each booking
    - Send to TurboDev webhook with type "hour_reminder"
    - Update reminder_one_hour_sent flag on success
    - Return ReminderResult with counts and errors

    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8_


  
  - [x] 4.4 Implement runHalfHourReminders function

    - Calculate time window (now + 25 to now + 35 minutes)
    - Query bookings where show_start_datetime is in window AND reminder_half_hour_sent = FALSE

    - Filter for non-null phone numbers and future shows only
    - Construct 30-minute reminder message for each booking
    - Send to TurboDev webhook with type "half_hour_reminder"
    - Update reminder_half_hour_sent flag on success
    - Return ReminderResult with counts and errors
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8_


- [x] 5. Implement reminder HTTP endpoints

  - [x] 5.1 Create reminder-routes.ts file

    - Create Express router for reminder endpoints
    - Implement validateReminderSecret middleware for authentication
    - Add logging for unauthorized access attempts

    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_
  
  - [x] 5.2 Implement POST /api/reminders/day-before endpoint

    - Apply validateReminderSecret middleware
    - Call runDayBeforeReminders from reminder service
    - Return JSON response with success, processed count, failed count, and duration

    - Add error handling and logging
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 9.1, 9.2, 9.6_
  
  - [x] 5.3 Implement POST /api/reminders/one-hour endpoint

    - Apply validateReminderSecret middleware


    - Call runOneHourReminders from reminder service
    - Return JSON response with success, processed count, failed count, and duration
    - Add error handling and logging
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 9.1, 9.2, 9.6_
  
  - [x] 5.4 Implement POST /api/reminders/half-hour endpoint

    - Apply validateReminderSecret middleware


    - Call runHalfHourReminders from reminder service
    - Return JSON response with success, processed count, failed count, and duration
    - Add error handling and logging
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 9.1, 9.2, 9.6_


  
  - [x] 5.5 Implement GET /api/reminders/status endpoint

    - Apply validateReminderSecret middleware
    - Query database for reminder statistics
    - Return system status and configuration info


    - _Requirements: 9.1, 9.2_



- [x] 6. Integrate confirmation into calendar event processor

  - [x] 6.1 Update calendar-event-processor.ts

    - Import sendInitialConfirmation from confirmation service
    - Parse show_date, show_start_time, show_end_time from calendar event
    - Add new reminder fields when creating booking (all set to false initially)


    - Add show_date, show_start_time, show_end_time fields to booking creation
    - Call sendInitialConfirmation after booking is created
    - Wrap confirmation call in try-catch to prevent booking creation failure
    - Add logging for confirmation success/failure
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 8.1, 8.2, 8.3_

- [x] 7. Register reminder routes in main application

  - Import reminderRoutes from reminder-routes.ts in server/routes.ts
  - Register reminder routes with app.use('/api/reminders', reminderRoutes)
  - Add console log to confirm reminder routes are registered
  - _Requirements: 3.1, 3.2, 3.3, 3.4_

- [x] 8. Update environment configuration

  - Add REMINDER_SECRET to .env file with secure value
  - Add REMINDER_WEBHOOK_URL to .env file (TurboDev endpoint)
  - Update .env.example with reminder configuration template
  - Document required environment variables
  - _Requirements: 3.1, 3.2, 10.1_

- [x] 9. Create deployment documentation


  - [x] 9.1 Create REMINDER_SYSTEM_SETUP.md

    - Document database migration steps
    - Document environment variable configuration
    - Document Cloud Scheduler setup for all three jobs
    - Include cURL commands for testing each endpoint
    - Document message templates
    - _Requirements: 4.1, 5.1, 6.1, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_
  
  - [x] 9.2 Create CLOUD_SCHEDULER_CONFIG.md

    - Document day-before job configuration (cron: 0 12 * * *, timezone: Asia/Kolkata)
    - Document 1-hour job configuration (cron: */5 * * * *, timezone: Asia/Kolkata)
    - Document 30-minute job configuration (cron: */5 * * * *, timezone: Asia/Kolkata)
    - Include headers and authentication setup
    - Document monitoring and alerting setup
    - _Requirements: 4.1, 5.1, 6.1, 9.1, 9.2_

- [ ] 10. Test reminder system end-to-end
  - [ ] 10.1 Test database migration
    - Run migration script on test database
    - Verify all new columns are created
    - Verify indexes are created
    - Verify existing data is preserved
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9_
  
  - [ ] 10.2 Test immediate confirmation
    - Create test booking via calendar sync
    - Verify confirmation_sent flag is updated
    - Verify TurboDev webhook is called with correct payload
    - Test with missing phone number (should skip)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_
  
  - [ ] 10.3 Test day-before reminder endpoint
    - Create test booking for tomorrow
    - Call /api/reminders/day-before with valid secret
    - Verify reminder is sent and flag is updated
    - Test with invalid secret (should return 401)
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_
  
  - [ ] 10.4 Test 1-hour reminder endpoint
    - Create test booking for 1 hour from now
    - Call /api/reminders/one-hour with valid secret
    - Verify reminder is sent and flag is updated
    - Test edge case: booking created 58 minutes before show
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8_
  
  - [ ] 10.5 Test 30-minute reminder endpoint
    - Create test booking for 30 minutes from now
    - Call /api/reminders/half-hour with valid secret
    - Verify reminder is sent and flag is updated
    - Test edge case: booking created 28 minutes before show
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8_
  
  - [ ] 10.6 Test edge cases
    - Test booking without phone number (should skip all reminders)
    - Test booking for past show (should be excluded from queries)
    - Test late booking (2 minutes before show - only confirmation sent)
    - Test same-day booking (no day-before, but hour and half-hour work)
    - Verify error handling when TurboDev webhook fails
    - Verify batch processing continues after individual failure
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_
