# Design Document - WhatsApp Reminder System

## Overview

The WhatsApp Reminder System extends the existing Rosae booking platform to automatically send timely reminders to customers via the TurboDev webhook. The system is triggered by Google Cloud Scheduler and handles various edge cases including late bookings, same-day bookings, and bookings created very close to show time.

### Key Design Principles

1. **Non-blocking**: Reminder failures should not prevent booking creation or other reminders
2. **Idempotent**: Each reminder type can only be sent once per booking
3. **Timezone-aware**: All time calculations use Asia/Kolkata timezone consistently
4. **Secure**: All endpoints protected by shared secret authentication
5. **Resilient**: Individual failures don't stop batch processing

## Architecture

### High-Level Flow

```
Google Calendar Event → Booking Created → Immediate Confirmation
                                              ↓
                                    (Store in Database)
                                              ↓
                        ┌─────────────────────┴─────────────────────┐
                        ↓                     ↓                     ↓
            Cloud Scheduler          Cloud Scheduler       Cloud Scheduler
            (Daily 12 PM)            (Every 5 min)         (Every 5 min)
                        ↓                     ↓                     ↓
            Day-Before Reminder      1-Hour Reminder       30-Min Reminder
                        ↓                     ↓                     ↓
                        └─────────────────────┬─────────────────────┘
                                              ↓
                                    TurboDev Webhook
                                              ↓
                                    WhatsApp Message
```

### Component Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Express Application                       │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────┐         ┌──────────────────┐          │
│  │ Calendar Event   │────────▶│ Confirmation     │          │
│  │ Processor        │         │ Service          │          │
│  └──────────────────┘         └──────────────────┘          │
│                                         │                    │
│                                         ▼                    │
│  ┌──────────────────┐         ┌──────────────────┐          │
│  │ Reminder Routes  │────────▶│ Reminder Service │          │
│  │ (HTTP Endpoints) │         │                  │          │
│  └──────────────────┘         └──────────────────┘          │
│           │                            │                     │
│           │                            ▼                     │
│           │                   ┌──────────────────┐          │
│           └──────────────────▶│ TurboDev Webhook │          │
│                               │ Client           │          │
│                               └──────────────────┘          │
│                                         │                    │
└─────────────────────────────────────────┼────────────────────┘
                                          │
                                          ▼
                              ┌──────────────────────┐
                              │ TurboDev API         │
                              │ (External Service)   │
                              └──────────────────────┘
```

## Components and Interfaces

### 1. Database Schema Extensions

#### New Columns in `bookings` Table

```typescript
// Reminder tracking flags
confirmation_sent: boolean = false
reminder_day_before_sent: boolean = false
reminder_one_hour_sent: boolean = false
reminder_half_hour_sent: boolean = false
booking_created_at: timestamp = NOW()

// Show time fields
show_date: date
show_start_time: time
show_end_time: time
```

#### Computed Field

```typescript
// Computed in queries or application code
show_start_datetime = combine(show_date, show_start_time) AT TIME ZONE 'Asia/Kolkata'
```

#### Indexes

```sql
CREATE INDEX idx_bookings_show_date ON bookings(show_date);
CREATE INDEX idx_bookings_reminder_flags ON bookings(
  confirmation_sent, 
  reminder_day_before_sent, 
  reminder_one_hour_sent, 
  reminder_half_hour_sent
);
CREATE INDEX idx_bookings_phone_number ON bookings(phone_number) 
  WHERE phone_number IS NOT NULL;
```

### 2. Confirmation Service

**File**: `server/confirmation-service.ts`

#### Interface

```typescript
interface ConfirmationService {
  /**
   * Send initial confirmation for a new booking
   * Called immediately after booking creation
   */
  sendInitialConfirmation(bookingId: string): Promise<boolean>;
  
  /**
   * Check if confirmation was already sent
   */
  isConfirmationSent(bookingId: string): Promise<boolean>;
  
  /**
   * Retry confirmation for a booking (manual trigger)
   */
  retryConfirmation(bookingId: string): Promise<boolean>;
}
```

#### Behavior

1. Fetches booking details from database
2. Checks if `confirmation_sent` is FALSE and `phone_number` exists
3. Constructs confirmation message with booking details
4. Calls TurboDev webhook with type "confirmation"
5. Updates `confirmation_sent` to TRUE on success
6. Returns boolean indicating success/failure

### 3. Reminder Service

**File**: `server/reminder-service.ts`

#### Interface

```typescript
interface ReminderResult {
  success: boolean;
  processed: number;
  failed: number;
  errors: string[];
}

interface ReminderService {
  /**
   * Process day-before reminders for tomorrow's bookings
   * Triggered by Cloud Scheduler daily at 12:00 PM
   */
  runDayBeforeReminders(): Promise<ReminderResult>;
  
  /**
   * Process 1-hour before reminders
   * Triggered by Cloud Scheduler every 5 minutes
   */
  runOneHourReminders(): Promise<ReminderResult>;
  
  /**
   * Process 30-minute before reminders
   * Triggered by Cloud Scheduler every 5 minutes
   */
  runHalfHourReminders(): Promise<ReminderResult>;
}
```

#### Core Logic

**Day-Before Reminders**:
```typescript
1. Calculate tomorrow_date = today + 1 day (Asia/Kolkata)
2. Query bookings WHERE:
   - show_date = tomorrow_date
   - reminder_day_before_sent = FALSE
   - phone_number IS NOT NULL
   - show_start_datetime > NOW()
3. For each booking:
   - Construct message
   - Send to TurboDev webhook
   - Update reminder_day_before_sent = TRUE on success
4. Return result summary
```

**One-Hour Reminders**:
```typescript
1. Calculate window:
   - start = NOW() + 55 minutes
   - end = NOW() + 65 minutes
2. Query bookings WHERE:
   - show_start_datetime BETWEEN start AND end
   - reminder_one_hour_sent = FALSE
   - phone_number IS NOT NULL
   - show_start_datetime > NOW()
3. For each booking:
   - Construct message
   - Send to TurboDev webhook
   - Update reminder_one_hour_sent = TRUE on success
4. Return result summary
```

**Thirty-Minute Reminders**:
```typescript
1. Calculate window:
   - start = NOW() + 25 minutes
   - end = NOW() + 35 minutes
2. Query bookings WHERE:
   - show_start_datetime BETWEEN start AND end
   - reminder_half_hour_sent = FALSE
   - phone_number IS NOT NULL
   - show_start_datetime > NOW()
3. For each booking:
   - Construct message
   - Send to TurboDev webhook
   - Update reminder_half_hour_sent = TRUE on success
4. Return result summary
```

### 4. Reminder Routes

**File**: `server/reminder-routes.ts`

#### Endpoints

```typescript
POST /api/reminders/day-before
POST /api/reminders/one-hour
POST /api/reminders/half-hour
GET  /api/reminders/status
```

#### Security Middleware

```typescript
function validateReminderSecret(req, res, next) {
  const providedSecret = req.headers['x-rosae-secret'];
  const expectedSecret = process.env.REMINDER_SECRET;
  
  if (!expectedSecret) {
    return res.status(500).json({ 
      error: 'Server configuration error' 
    });
  }
  
  if (providedSecret !== expectedSecret) {
    console.warn(`Unauthorized reminder request from ${req.ip}`);
    return res.status(401).json({ 
      error: 'Unauthorized' 
    });
  }
  
  next();
}
```

#### Response Format

```typescript
{
  success: boolean;
  type: 'day_before_reminder' | 'one_hour_reminder' | 'half_hour_reminder';
  processed: number;
  failed: number;
  duration_ms: number;
  timestamp: string;
  errors?: string[];
}
```

### 5. TurboDev Webhook Client

**Integration Point**: Reuse existing `turbodev-webhook-service.ts` or create dedicated reminder webhook function

#### Payload Format

```typescript
{
  type: 'confirmation' | 'day_before_reminder' | 'hour_reminder' | 'half_hour_reminder';
  booking_id: string;
  customer_name: string;
  customer_phone: string;
  theatre_name: string;
  booking_date: string;  // YYYY-MM-DD
  booking_time: string;  // HH:MM
  total_amount?: number;
  message: string;       // Full reminder text
}
```

#### Message Templates

**Confirmation**:
```
Hi {customer_name}, your booking at {theatre_name} is confirmed for {date} at {time}. Total: ₹{amount}. Thank you! - Rosae
```

**Day-Before**:
```
Hi {customer_name}, this is a reminder that your show at {theatre_name} is booked for tomorrow at {time}. Please arrive 10 minutes early. - Rosae
```

**1-Hour**:
```
Reminder: Your show at {theatre_name} starts in about 1 hour at {time}. See you soon! - Rosae
```

**30-Minute**:
```
Reminder: Your show at {theatre_name} starts in about 30 minutes at {time}. We're excited to host you! - Rosae
```

### 6. Calendar Event Processor Integration

**File**: `server/calendar-event-processor.ts`

#### Modifications

```typescript
// After creating booking
const booking = await storage.createBooking({
  // ... existing fields ...
  
  // Add new fields
  confirmationSent: false,
  reminderDayBeforeSent: false,
  reminderOneHourSent: false,
  reminderHalfHourSent: false,
  bookingCreatedAt: new Date(),
  showDate: parseShowDate(event),
  showStartTime: parseShowStartTime(event),
  showEndTime: parseShowEndTime(event),
});

// Send immediate confirmation
try {
  await sendInitialConfirmation(booking.id);
} catch (error) {
  console.error('Confirmation failed:', error);
  // Don't fail booking creation
}
```

## Data Models

### Extended Booking Model

```typescript
interface Booking {
  // Existing fields
  id: string;
  theatreName: string;
  timeSlot: string;
  guests: number;
  customerName: string;
  phoneNumber: string | null;
  totalAmount: number;
  bookingDate: string;
  // ... other existing fields ...
  
  // New reminder fields
  confirmationSent: boolean;
  reminderDayBeforeSent: boolean;
  reminderOneHourSent: boolean;
  reminderHalfHourSent: boolean;
  bookingCreatedAt: Date;
  showDate: string;          // YYYY-MM-DD
  showStartTime: string;     // HH:MM
  showEndTime: string;       // HH:MM
}
```

### Reminder Query Result

```typescript
interface BookingForReminder {
  id: string;
  customerName: string;
  phoneNumber: string;
  theatreName: string;
  showDate: string;
  showStartTime: string;
  totalAmount: number;
}
```

## Error Handling

### Error Categories

1. **Configuration Errors**
   - Missing REMINDER_SECRET
   - Missing TurboDev webhook URL
   - Action: Return HTTP 500, log error

2. **Authentication Errors**
   - Invalid or missing X-ROSAE-SECRET header
   - Action: Return HTTP 401, log attempt

3. **Database Errors**
   - Query failures
   - Connection issues
   - Action: Log error, return HTTP 500, don't update flags

4. **Webhook Errors**
   - Timeout (>10 seconds)
   - HTTP errors (4xx, 5xx)
   - Network failures
   - Action: Log error, continue with next booking, don't update flag

5. **Data Validation Errors**
   - Missing phone number
   - Invalid date/time
   - Action: Skip booking, log warning, continue

### Error Recovery

- **Retry Logic**: No automatic retries (Cloud Scheduler will retry on next run)
- **Partial Failures**: Continue processing remaining bookings
- **Flag Management**: Only update flags on successful webhook call
- **Logging**: Comprehensive error logging for debugging

## Testing Strategy

### Unit Tests

1. **Reminder Service Tests**
   - Test time window calculations
   - Test query logic with mock database
   - Test message formatting
   - Test flag updates
   - Test error handling

2. **Confirmation Service Tests**
   - Test immediate confirmation logic
   - Test duplicate prevention
   - Test missing phone number handling

3. **Route Handler Tests**
   - Test authentication middleware
   - Test request/response formats
   - Test error responses

### Integration Tests

1. **End-to-End Reminder Flow**
   - Create test booking
   - Trigger reminder endpoint
   - Verify webhook called
   - Verify flag updated

2. **Edge Case Tests**
   - Late booking (created 2 minutes before show)
   - Same-day booking
   - Booking without phone number
   - Past show booking

3. **Security Tests**
   - Test with invalid secret
   - Test with missing secret
   - Test with correct secret

### Manual Testing

1. **Local Testing with cURL**
   ```bash
   curl -X POST http://localhost:5000/api/reminders/day-before \
     -H "X-ROSAE-SECRET: test-secret" \
     -H "Content-Type: application/json"
   ```

2. **Cloud Scheduler Testing**
   - Create test jobs in GCP
   - Verify jobs trigger correctly
   - Check logs for execution

3. **TurboDev Webhook Testing**
   - Send test payloads
   - Verify WhatsApp messages received
   - Check message formatting

## Deployment Considerations

### Environment Variables

```env
# Required
REMINDER_SECRET=your-secure-secret-here
TURBODEV_API_URL=https://rosa-prodd.onrender.com/api/webhooks/booking

# Optional
TURBODEV_API_TOKEN=none  # If TurboDev requires auth
```

### Database Migration

1. Run migration script to add new columns
2. Backfill existing bookings with show_date/show_start_time from bookingDate/timeSlot
3. Create indexes for performance

### Cloud Scheduler Setup

1. **Day-Before Job**
   - Frequency: `0 12 * * *` (Daily at 12 PM)
   - Timezone: Asia/Kolkata
   - URL: `https://your-domain.com/api/reminders/day-before`
   - Method: POST
   - Headers: `X-ROSAE-SECRET: your-secret`

2. **1-Hour Job**
   - Frequency: `*/5 * * * *` (Every 5 minutes)
   - Timezone: Asia/Kolkata
   - URL: `https://your-domain.com/api/reminders/one-hour`
   - Method: POST
   - Headers: `X-ROSAE-SECRET: your-secret`

3. **30-Minute Job**
   - Frequency: `*/5 * * * *` (Every 5 minutes)
   - Timezone: Asia/Kolkata
   - URL: `https://your-domain.com/api/reminders/half-hour`
   - Method: POST
   - Headers: `X-ROSAE-SECRET: your-secret`

### Monitoring

1. **Logs to Monitor**
   - Reminder endpoint calls
   - Booking counts per run
   - Success/failure rates
   - Webhook response times

2. **Metrics to Track**
   - Reminders sent per day
   - Failure rate
   - Average processing time
   - Bookings without phone numbers

3. **Alerts to Configure**
   - High failure rate (>10%)
   - No reminders sent in 24 hours
   - Authentication failures

## Performance Optimization

### Database Queries

- Use indexes on frequently queried columns
- Limit result sets to necessary fields
- Use parameterized queries for safety

### Webhook Calls

- Add 100ms delay between calls to avoid rate limiting
- Set 10-second timeout to prevent hanging
- Process in batches if volume is high

### Scalability

- Stateless design allows horizontal scaling
- Cloud Scheduler handles distribution
- Database connection pooling for concurrent requests

## Security Considerations

1. **Authentication**: Shared secret in headers
2. **SQL Injection**: Parameterized queries only
3. **Rate Limiting**: 100ms delay between webhook calls
4. **Logging**: Don't log sensitive customer data
5. **HTTPS**: All webhook calls over HTTPS
6. **Secret Management**: Store REMINDER_SECRET in environment variables, not code

## Edge Case Handling

### Scenario Matrix

| Booking Time | Show Time | Day-Before | 1-Hour | 30-Min | Confirmation |
|--------------|-----------|------------|--------|--------|--------------|
| Yesterday    | Tomorrow  | ✅ Sent    | ✅ Sent | ✅ Sent | ✅ Sent      |
| Today 10 AM  | Today 3 PM| ❌ Skipped | ✅ Sent | ✅ Sent | ✅ Sent      |
| Today 2:02 PM| Today 3 PM| ❌ Skipped | ✅ Sent | ✅ Sent | ✅ Sent      |
| Today 2:58 PM| Today 3 PM| ❌ Skipped | ❌ Skipped | ✅ Sent | ✅ Sent   |
| Today 2:59 PM| Today 3 PM| ❌ Skipped | ❌ Skipped | ❌ Skipped | ✅ Sent |
| After show   | Past      | ❌ Skipped | ❌ Skipped | ❌ Skipped | ✅ Sent |

### Handling Logic

1. **Late Bookings**: Only send reminders for windows that haven't passed
2. **No Phone Number**: Skip all reminders, log warning
3. **Past Shows**: Exclude from all reminder queries
4. **Duplicate Prevention**: Check flags before sending
5. **Timezone Consistency**: All calculations in Asia/Kolkata

## Future Enhancements

1. **Retry Mechanism**: Automatic retry for failed webhooks
2. **Admin Dashboard**: View reminder statistics and logs
3. **Custom Messages**: Allow theatre-specific message templates
4. **SMS Fallback**: Send SMS if WhatsApp fails
5. **Reminder Preferences**: Allow customers to opt-out
6. **Multi-language**: Support messages in multiple languages
7. **Analytics**: Track open rates and customer engagement
