# Requirements Document - WhatsApp Reminder System

## Introduction

This document outlines the requirements for implementing an automated WhatsApp reminder system for Rosae booking management. The system will send timely reminders to customers about their upcoming shows via the TurboDev webhook integration, triggered by Google Cloud Scheduler.

## Glossary

- **Booking System**: The Rosae Node.js + Express + PostgreSQL/SQLite backend that manages theatre bookings
- **TurboDev Webhook**: External WhatsApp messaging service endpoint at https://rosa-prodd.onrender.com/api/webhooks/booking
- **Cloud Scheduler**: Google Cloud Scheduler service that triggers HTTP endpoints on a schedule
- **Reminder Service**: Backend service module that processes and sends reminders
- **Show Time**: The scheduled date and time when a customer's booking begins
- **Booking Created Time**: The timestamp when a booking record was created in the database
- **Asia/Kolkata Timezone**: The application timezone (IST) used for all time calculations

## Requirements

### Requirement 1: Database Schema Extension

**User Story:** As a system administrator, I want the database to track reminder status for each booking, so that the system knows which reminders have been sent and prevents duplicate messages.

#### Acceptance Criteria

1. WHEN the database migration is applied, THE Booking System SHALL add a `confirmation_sent` boolean column with default value FALSE to the bookings table
2. WHEN the database migration is applied, THE Booking System SHALL add a `reminder_day_before_sent` boolean column with default value FALSE to the bookings table
3. WHEN the database migration is applied, THE Booking System SHALL add a `reminder_one_hour_sent` boolean column with default value FALSE to the bookings table
4. WHEN the database migration is applied, THE Booking System SHALL add a `reminder_half_hour_sent` boolean column with default value FALSE to the bookings table
5. WHEN the database migration is applied, THE Booking System SHALL add a `booking_created_at` timestamp column with default value NOW() to the bookings table
6. WHEN the database migration is applied, THE Booking System SHALL add a `show_date` date column to the bookings table
7. WHEN the database migration is applied, THE Booking System SHALL add a `show_start_time` time column to the bookings table
8. WHEN the database migration is applied, THE Booking System SHALL add a `show_end_time` time column to the bookings table
9. WHEN the database migration is applied, THE Booking System SHALL create indexes on show_date, reminder flags, and phone_number columns for query performance

### Requirement 2: Immediate Booking Confirmation

**User Story:** As a customer, I want to receive an immediate WhatsApp confirmation when my booking is created, so that I have proof of my reservation.

#### Acceptance Criteria

1. WHEN a new booking is created from Google Calendar sync, THE Booking System SHALL check if confirmation_sent is FALSE
2. IF confirmation_sent is FALSE AND phone_number is present, THEN THE Booking System SHALL send a POST request to the TurboDev Webhook with booking details
3. WHEN the TurboDev Webhook returns HTTP status 2xx, THE Booking System SHALL update confirmation_sent to TRUE for that booking
4. IF the TurboDev Webhook call fails, THEN THE Booking System SHALL log the error without failing the booking creation
5. WHEN sending confirmation, THE Booking System SHALL include customer_name, phone_number, theatre_name, show_date, show_start_time, and total_amount in the payload

### Requirement 3: Cloud Scheduler Endpoint Security

**User Story:** As a security administrator, I want all reminder endpoints to be protected by a shared secret, so that only authorized Cloud Scheduler jobs can trigger reminders.

#### Acceptance Criteria

1. WHEN a request is received at any reminder endpoint, THE Reminder Service SHALL read the X-ROSAE-SECRET header value
2. WHEN the X-ROSAE-SECRET header value does not match process.env.REMINDER_SECRET, THE Reminder Service SHALL return HTTP 401 Unauthorized
3. WHEN the X-ROSAE-SECRET header is missing, THE Reminder Service SHALL return HTTP 401 Unauthorized
4. WHEN the X-ROSAE-SECRET header matches the configured secret, THE Reminder Service SHALL process the reminder request
5. WHEN an unauthorized request is detected, THE Reminder Service SHALL log the attempt with IP address and provided secret value

### Requirement 4: Day-Before Reminder Processing

**User Story:** As a customer, I want to receive a reminder the day before my show at 12:00 PM, so that I can plan my visit in advance.

#### Acceptance Criteria

1. WHEN the /api/reminders/day-before endpoint is called, THE Reminder Service SHALL calculate tomorrow's date in Asia/Kolkata timezone
2. WHEN querying for eligible bookings, THE Reminder Service SHALL select bookings WHERE show_date equals tomorrow AND reminder_day_before_sent is FALSE AND phone_number is not null AND show_start_datetime is greater than current time
3. FOR EACH eligible booking, THE Reminder Service SHALL construct a message containing customer_name, theatre_name, and show_start_time
4. WHEN sending to TurboDev Webhook, THE Reminder Service SHALL include type as "day_before_reminder" in the payload
5. WHEN TurboDev Webhook returns HTTP 2xx, THE Reminder Service SHALL update reminder_day_before_sent to TRUE for that booking
6. WHEN processing completes, THE Reminder Service SHALL return a JSON response with counts of processed and failed reminders
7. IF a booking was created after 12:00 PM for tomorrow's show, THEN THE Reminder Service SHALL not send day-before reminder but SHALL still send hour and half-hour reminders

### Requirement 5: One-Hour Before Reminder Processing

**User Story:** As a customer, I want to receive a reminder one hour before my show, so that I have time to prepare and travel to the venue.

#### Acceptance Criteria

1. WHEN the /api/reminders/one-hour endpoint is called, THE Reminder Service SHALL calculate a time window from now plus 55 minutes to now plus 65 minutes
2. WHEN querying for eligible bookings, THE Reminder Service SHALL select bookings WHERE show_start_datetime is between the calculated window AND reminder_one_hour_sent is FALSE AND phone_number is not null AND show_start_datetime is greater than current time
3. FOR EACH eligible booking, THE Reminder Service SHALL construct a message containing theatre_name and show_start_time
4. WHEN sending to TurboDev Webhook, THE Reminder Service SHALL include type as "hour_reminder" in the payload
5. WHEN TurboDev Webhook returns HTTP 2xx, THE Reminder Service SHALL update reminder_one_hour_sent to TRUE for that booking
6. WHEN processing completes, THE Reminder Service SHALL return a JSON response with counts of processed and failed reminders
7. IF a booking is created at 2:02 PM for a 3:00 PM show, THEN THE Reminder Service SHALL send the one-hour reminder when the scheduler runs around 2:05 PM
8. IF a booking is created at 2:58 PM for a 3:00 PM show, THEN THE Reminder Service SHALL skip the one-hour reminder as the window has passed

### Requirement 6: Thirty-Minute Before Reminder Processing

**User Story:** As a customer, I want to receive a final reminder thirty minutes before my show, so that I can leave immediately if needed.

#### Acceptance Criteria

1. WHEN the /api/reminders/half-hour endpoint is called, THE Reminder Service SHALL calculate a time window from now plus 25 minutes to now plus 35 minutes
2. WHEN querying for eligible bookings, THE Reminder Service SHALL select bookings WHERE show_start_datetime is between the calculated window AND reminder_half_hour_sent is FALSE AND phone_number is not null AND show_start_datetime is greater than current time
3. FOR EACH eligible booking, THE Reminder Service SHALL construct a message containing theatre_name and show_start_time
4. WHEN sending to TurboDev Webhook, THE Reminder Service SHALL include type as "half_hour_reminder" in the payload
5. WHEN TurboDev Webhook returns HTTP 2xx, THE Reminder Service SHALL update reminder_half_hour_sent to TRUE for that booking
6. WHEN processing completes, THE Reminder Service SHALL return a JSON response with counts of processed and failed reminders
7. IF a booking is created 29 minutes before show time, THEN THE Reminder Service SHALL send the thirty-minute reminder when the scheduler runs within the window
8. IF a booking is created 2 minutes before show time, THEN THE Reminder Service SHALL skip the thirty-minute reminder as the window has passed

### Requirement 7: Error Handling and Resilience

**User Story:** As a system administrator, I want the reminder system to handle errors gracefully, so that one failure doesn't prevent other reminders from being sent.

#### Acceptance Criteria

1. WHEN processing a batch of reminders, THE Reminder Service SHALL continue processing remaining bookings if one booking fails
2. WHEN a TurboDev Webhook call fails, THE Reminder Service SHALL log the error with booking ID and error message
3. WHEN a TurboDev Webhook call times out after 10 seconds, THE Reminder Service SHALL treat it as a failure and continue
4. WHEN processing completes, THE Reminder Service SHALL return counts of both successful and failed reminders
5. WHEN a database query fails, THE Reminder Service SHALL log the error and return HTTP 500 with error details
6. WHEN processing reminders, THE Reminder Service SHALL add a 100ms delay between webhook calls to avoid rate limiting

### Requirement 8: Edge Case Handling

**User Story:** As a system administrator, I want the reminder system to handle edge cases correctly, so that customers receive appropriate reminders regardless of booking timing.

#### Acceptance Criteria

1. WHEN a booking is created after the show time, THE Reminder Service SHALL not send any time-based reminders but SHALL send confirmation if phone number is present
2. WHEN a booking has no phone number, THE Reminder Service SHALL skip all reminder processing for that booking
3. WHEN a booking's show_start_datetime is in the past, THE Reminder Service SHALL exclude it from all reminder queries
4. WHEN calculating show_start_datetime, THE Reminder Service SHALL combine show_date and show_start_time in Asia/Kolkata timezone
5. WHEN a booking is created very close to show time, THE Reminder Service SHALL only send reminders for windows that have not yet passed
6. WHEN querying bookings, THE Reminder Service SHALL use parameterized SQL queries to prevent injection attacks

### Requirement 9: Logging and Monitoring

**User Story:** As a system administrator, I want comprehensive logging of reminder operations, so that I can monitor system health and troubleshoot issues.

#### Acceptance Criteria

1. WHEN each reminder endpoint is called, THE Reminder Service SHALL log the operation start with timestamp
2. WHEN querying for eligible bookings, THE Reminder Service SHALL log the count of bookings found
3. WHEN sending each reminder, THE Reminder Service SHALL log the booking ID and customer name
4. WHEN a reminder is successfully sent, THE Reminder Service SHALL log success with booking ID
5. WHEN a reminder fails, THE Reminder Service SHALL log the error with booking ID and error message
6. WHEN processing completes, THE Reminder Service SHALL log summary statistics including processed count, failed count, and duration
7. WHEN an unauthorized request is received, THE Reminder Service SHALL log the IP address and provided secret

### Requirement 10: TurboDev Webhook Integration

**User Story:** As a system integrator, I want all reminders to use the existing TurboDev webhook format, so that WhatsApp messages are delivered consistently.

#### Acceptance Criteria

1. WHEN sending any reminder type, THE Reminder Service SHALL POST to https://rosa-prodd.onrender.com/api/webhooks/booking
2. WHEN constructing the payload, THE Reminder Service SHALL include type field indicating reminder type
3. WHEN constructing the payload, THE Reminder Service SHALL include booking_id, customer_name, customer_phone, theatre_name, booking_date, booking_time, and message fields
4. WHEN sending the request, THE Reminder Service SHALL set Content-Type header to application/json
5. WHEN the webhook returns status 200, 201, or 204, THE Reminder Service SHALL consider it successful
6. WHEN the webhook returns any other status, THE Reminder Service SHALL consider it failed and log the status code
7. WHEN the webhook request times out, THE Reminder Service SHALL log timeout error and continue processing
