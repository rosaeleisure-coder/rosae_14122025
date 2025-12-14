# Design Document

## Overview

This document describes the technical design for implementing real-time Google Calendar synchronization with automated WhatsApp messaging in the Rosae Theatre Management System. The solution leverages Google Calendar Push Notifications (webhooks) to detect new events within 1-3 seconds and automatically triggers WhatsApp messages via the TurboDev API.

### Key Design Principles

1. **Event-Driven Architecture**: Use webhooks instead of polling for real-time responsiveness
2. **Idempotency**: Prevent duplicate bookings using unique event IDs
3. **Fault Tolerance**: Gracefully handle API failures without data loss
4. **Separation of Concerns**: Modular design with clear boundaries between components
5. **Backward Compatibility**: Maintain existing manual sync functionality

### System Context

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│  Google         │         │  Rosae Theatre   │         │  TurboDev       │
│  Calendar API   │◄────────┤  Management      ├────────►│  WhatsApp API   │
│                 │ Webhook │  System          │ HTTP    │                 │
└─────────────────┘         └──────────────────┘         └─────────────────┘
                                     │
                                     ▼
                            ┌──────────────────┐
                            │  PostgreSQL      │
                            │  Database        │
                            └──────────────────┘
```

## Architecture

### High-Level Component Diagram

```
┌────────────────────────────────────────────────────────────────┐
│                     Rosae Theatre System                        │
├────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────────┐      ┌──────────────────┐              │
│  │  OAuth Manager   │      │  Watch Manager   │              │
│  │  - Token Storage │      │  - Setup Watch   │              │
│  │  - Auto Refresh  │      │  - Renew Watch   │              │
│  └──────────────────┘      └──────────────────┘              │
│           │                         │                          │
│           └─────────┬───────────────┘                          │
│                     ▼                                          │
│  ┌──────────────────────────────────────────────┐             │
│  │         Webhook Handler                      │             │
│  │  - Validate Request                          │             │
│  │  - Fetch Changed Events                      │             │
│  │  - Process Asynchronously                    │             │
│  └──────────────────────────────────────────────┘             │
│                     │                                          │
│                     ▼                                          │
│  ┌──────────────────────────────────────────────┐             │
│  │         Event Processor                      │             │
│  │  - Parse Event Data                          │             │
│  │  - Create/Update Booking                     │             │
│  │  - Trigger WhatsApp                          │             │
│  └──────────────────────────────────────────────┘             │
│           │                         │                          │
│           ▼                         ▼                          │
│  ┌─────────────────┐      ┌─────────────────┐                │
│  │  Database       │      │  WhatsApp       │                │
│  │  Service        │      │  Service        │                │
│  └─────────────────┘      └─────────────────┘                │
│                                                                 │
└────────────────────────────────────────────────────────────────┘
```


## Components and Interfaces

### 1. OAuth Manager (`server/google-oauth-manager.ts`)

**Purpose**: Manage Google OAuth2 tokens with automatic refresh

**Responsibilities**:
- Retrieve tokens from database
- Refresh expired tokens automatically
- Update tokens in database
- Provide authenticated OAuth2 client

**Interface**:
```typescript
interface GoogleOAuthManager {
  getAuthenticatedClient(): Promise<OAuth2Client | null>;
  refreshTokenIfNeeded(): Promise<void>;
  storeTokens(tokens: TokenData): Promise<void>;
}

interface TokenData {
  access_token: string;
  refresh_token: string;
  expiry_date: number;
  token_type: string;
  scope?: string;
}
```

**Key Methods**:
- `getAuthenticatedClient()`: Returns OAuth2 client with valid tokens
- `refreshTokenIfNeeded()`: Checks expiry and refreshes if needed
- `storeTokens()`: Persists tokens to database

**Dependencies**:
- `googleapis` library for OAuth2Client
- `storage` module for database operations
- Environment variables: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI

### 2. Watch Manager (`server/calendar-watch-manager.ts`)

**Purpose**: Manage Google Calendar watch channel lifecycle

**Responsibilities**:
- Create watch channels on startup
- Renew channels before expiration
- Stop channels on shutdown
- Store channel metadata in database

**Interface**:
```typescript
interface CalendarWatchManager {
  initializeWatch(): Promise<WatchChannel | null>;
  renewWatch(): Promise<WatchChannel | null>;
  stopWatch(channelId: string, resourceId: string): Promise<boolean>;
  getWatchStatus(): Promise<WatchStatus>;
  scheduleRenewal(expirationTime: number): void;
}

interface WatchChannel {
  id: string;
  resourceId: string;
  calendarId: string;
  expiration: number;
  syncToken?: string;
}

interface WatchStatus {
  isActive: boolean;
  channelId?: string;
  expiresAt?: number;
  timeUntilExpiration?: number;
}
```

**Key Methods**:
- `initializeWatch()`: Sets up watch channel with Google Calendar API
- `renewWatch()`: Stops old channel and creates new one
- `stopWatch()`: Gracefully terminates watch channel
- `scheduleRenewal()`: Sets up automatic renewal timer

**Dependencies**:
- `google-oauth-manager` for authenticated client
- `storage` module for channel persistence
- Environment variables: BASE_URL, CALENDAR_WATCH_ENABLED

### 3. Webhook Handler (`server/calendar-webhook-handler.ts`)

**Purpose**: Process incoming Google Calendar push notifications

**Responsibilities**:
- Validate webhook requests
- Fetch changed events using sync tokens
- Queue events for processing
- Respond quickly to Google (< 3 seconds)

**Interface**:
```typescript
interface WebhookHandler {
  handleNotification(req: Request, res: Response): Promise<void>;
  validateRequest(headers: Headers): boolean;
  fetchChangedEvents(syncToken?: string): Promise<CalendarEvent[]>;
  processEventsAsync(events: CalendarEvent[]): Promise<void>;
}

interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: { dateTime: string };
  end: { dateTime: string };
  status: string;
}
```

**Key Methods**:
- `handleNotification()`: Main webhook endpoint handler
- `validateRequest()`: Checks X-Goog headers
- `fetchChangedEvents()`: Uses events.list() with syncToken
- `processEventsAsync()`: Queues events for background processing

**Dependencies**:
- `google-oauth-manager` for API access
- `event-processor` for booking creation
- `storage` module for sync token persistence

### 4. Event Processor (`server/calendar-event-processor.ts`)

**Purpose**: Convert calendar events into booking records

**Responsibilities**:
- Parse event data into booking fields
- Check for duplicate bookings
- Create or update booking records
- Trigger WhatsApp notifications

**Interface**:
```typescript
interface EventProcessor {
  processEvent(event: CalendarEvent): Promise<ProcessResult>;
  parseEventData(event: CalendarEvent): BookingData | null;
  createOrUpdateBooking(data: BookingData): Promise<Booking>;
  shouldSkipEvent(eventId: string): Promise<boolean>;
}

interface BookingData {
  theatreName: string;
  customerName: string;
  phoneNumber?: string;
  guests: number;
  bookingDate: string;
  timeSlot: string;
  totalAmount: number;
  cashAmount: number;
  upiAmount: number;
  googleEventId: string;
}

interface ProcessResult {
  success: boolean;
  bookingId?: string;
  action: 'created' | 'updated' | 'skipped';
  error?: string;
}
```

**Key Methods**:
- `processEvent()`: Main processing pipeline
- `parseEventData()`: Extracts booking info from event
- `createOrUpdateBooking()`: Upserts booking in database
- `shouldSkipEvent()`: Checks if event was already processed

**Dependencies**:
- `calendar-sync` module for parsing logic (reuse existing)
- `whatsapp-service` for notifications
- `storage` module for database operations

### 5. WhatsApp Service (`server/whatsapp-service.ts`)

**Purpose**: Send automated WhatsApp messages via TurboDev API

**Responsibilities**:
- Format phone numbers
- Construct message templates
- Make API requests to TurboDev
- Handle API errors gracefully

**Interface**:
```typescript
interface WhatsAppService {
  sendBookingConfirmation(booking: Booking): Promise<SendResult>;
  formatPhoneNumber(phone: string): string;
  constructMessage(booking: Booking): string;
}

interface SendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

interface TurboDevRequest {
  to: string;
  message: string;
  type: 'text';
}
```

**Key Methods**:
- `sendBookingConfirmation()`: Main entry point for sending messages
- `formatPhoneNumber()`: Adds +91 prefix if needed
- `constructMessage()`: Builds message from booking data

**Dependencies**:
- `axios` for HTTP requests
- Environment variables: TURBODEV_API_URL, TURBODEV_API_TOKEN

### 6. Database Service Extensions (`server/storage.ts`)

**Purpose**: Extend existing storage module with new operations

**New Methods**:
```typescript
interface StorageExtensions {
  // Watch channel management
  getActiveWatchChannel(): Promise<WatchChannel | null>;
  saveWatchChannel(channel: WatchChannel): Promise<void>;
  updateSyncToken(channelId: string, syncToken: string): Promise<void>;
  deleteWatchChannel(channelId: string): Promise<void>;
  
  // Event tracking
  getBookingByGoogleEventId(eventId: string): Promise<Booking | null>;
  markEventProcessed(eventId: string, bookingId: string): Promise<void>;
  
  // Logging
  logSyncOperation(operation: SyncLog): Promise<void>;
  getRecentSyncLogs(limit: number): Promise<SyncLog[]>;
}

interface SyncLog {
  timestamp: Date;
  operation: string;
  status: 'success' | 'error';
  details: string;
  eventId?: string;
  bookingId?: string;
}
```


## Data Models

### Database Schema Changes

#### New Table: calendar_watch_channels

```sql
CREATE TABLE calendar_watch_channels (
  id TEXT PRIMARY KEY DEFAULT (uuid_generate_v4()),
  channel_id TEXT NOT NULL UNIQUE,
  resource_id TEXT NOT NULL,
  calendar_id TEXT NOT NULL DEFAULT 'primary',
  expiration BIGINT NOT NULL,
  sync_token TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_watch_channels_active ON calendar_watch_channels(is_active);
CREATE INDEX idx_watch_channels_expiration ON calendar_watch_channels(expiration);
```

**Purpose**: Store active watch channel metadata for persistence across restarts

**Key Fields**:
- `channel_id`: Unique identifier for the watch channel
- `resource_id`: Google's resource identifier for the calendar
- `expiration`: Unix timestamp when channel expires
- `sync_token`: Incremental sync token for efficient updates
- `is_active`: Flag to mark current active channel

#### Modified Table: bookings

```sql
-- Add new column for Google event tracking
ALTER TABLE bookings ADD COLUMN google_event_id TEXT UNIQUE;

-- Create index for fast lookup
CREATE INDEX idx_bookings_google_event_id ON bookings(google_event_id);

-- Add constraint to prevent duplicates
ALTER TABLE bookings ADD CONSTRAINT unique_google_event_id UNIQUE (google_event_id);
```

**Purpose**: Link bookings to Google Calendar events and prevent duplicate processing

#### New Table: calendar_sync_logs

```sql
CREATE TABLE calendar_sync_logs (
  id TEXT PRIMARY KEY DEFAULT (uuid_generate_v4()),
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  operation TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('success', 'error', 'warning')),
  details TEXT,
  event_id TEXT,
  booking_id TEXT REFERENCES bookings(id),
  error_message TEXT,
  duration_ms INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sync_logs_timestamp ON calendar_sync_logs(timestamp DESC);
CREATE INDEX idx_sync_logs_status ON calendar_sync_logs(status);
```

**Purpose**: Audit trail for all sync operations for debugging and monitoring

### Data Flow Diagrams

#### Webhook Processing Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    Webhook Notification Flow                     │
└─────────────────────────────────────────────────────────────────┘

Google Calendar                 Webhook Handler              Event Processor
      │                               │                            │
      │  POST /api/calendar/webhook   │                            │
      ├──────────────────────────────►│                            │
      │                               │                            │
      │                               │ Validate Headers           │
      │                               ├──────────┐                 │
      │                               │          │                 │
      │                               │◄─────────┘                 │
      │                               │                            │
      │  HTTP 200 OK                  │                            │
      │◄──────────────────────────────┤                            │
      │                               │                            │
      │                               │ Fetch Changed Events       │
      │                               │ (with syncToken)           │
      │                               ├──────────┐                 │
      │                               │          │                 │
      │                               │◄─────────┘                 │
      │                               │                            │
      │                               │ Queue Events               │
      │                               ├───────────────────────────►│
      │                               │                            │
      │                               │                            │ Parse Event
      │                               │                            ├──────────┐
      │                               │                            │          │
      │                               │                            │◄─────────┘
      │                               │                            │
      │                               │                            │ Check Duplicate
      │                               │                            ├──────────┐
      │                               │                            │          │
      │                               │                            │◄─────────┘
      │                               │                            │
      │                               │                            │ Create/Update
      │                               │                            │ Booking
      │                               │                            ├──────────┐
      │                               │                            │          │
      │                               │                            │◄─────────┘
      │                               │                            │
      │                               │                            │ Trigger
      │                               │                            │ WhatsApp
      │                               │                            ├──────────┐
      │                               │                            │          │
      │                               │                            │◄─────────┘
      │                               │                            │
```

#### Watch Channel Lifecycle

```
┌─────────────────────────────────────────────────────────────────┐
│                  Watch Channel Lifecycle                         │
└─────────────────────────────────────────────────────────────────┘

Server Startup          Watch Manager           Google Calendar API
      │                       │                          │
      │ Initialize            │                          │
      ├──────────────────────►│                          │
      │                       │                          │
      │                       │ Create Watch Channel     │
      │                       ├─────────────────────────►│
      │                       │                          │
      │                       │ Channel Created          │
      │                       │◄─────────────────────────┤
      │                       │                          │
      │                       │ Store Channel Data       │
      │                       ├──────────┐               │
      │                       │          │               │
      │                       │◄─────────┘               │
      │                       │                          │
      │                       │ Schedule Renewal         │
      │                       │ (23 hours)               │
      │                       ├──────────┐               │
      │                       │          │               │
      │                       │◄─────────┘               │
      │                       │                          │
      │                       │                          │
      │                       │ ... 23 hours later ...   │
      │                       │                          │
      │                       │ Stop Old Channel         │
      │                       ├─────────────────────────►│
      │                       │                          │
      │                       │ Create New Channel       │
      │                       ├─────────────────────────►│
      │                       │                          │
      │                       │ Update Channel Data      │
      │                       ├──────────┐               │
      │                       │          │               │
      │                       │◄─────────┘               │
      │                       │                          │
```


## Error Handling

### Error Categories and Strategies

#### 1. OAuth Token Errors

**Scenarios**:
- Token expired
- Refresh token invalid
- OAuth credentials missing

**Strategy**:
```typescript
try {
  const client = await oauthManager.getAuthenticatedClient();
  if (!client) {
    throw new Error('OAuth client unavailable');
  }
} catch (error) {
  logger.error('OAuth error:', error);
  // Disable watch functionality
  // Log error for admin notification
  // Continue server startup without calendar sync
}
```

**Recovery**:
- Automatic token refresh on expiry
- Manual re-authentication via admin UI
- Graceful degradation to manual sync

#### 2. Watch Channel Errors

**Scenarios**:
- Channel creation fails (non-HTTPS URL)
- Channel expiration without renewal
- Invalid channel credentials

**Strategy**:
```typescript
try {
  const channel = await watchManager.initializeWatch();
  if (!channel) {
    logger.warn('Watch channel not created - check BASE_URL is HTTPS');
    return; // Skip watch setup, manual sync still works
  }
} catch (error) {
  logger.error('Watch channel error:', error);
  // Retry after 5 minutes
  setTimeout(() => watchManager.initializeWatch(), 5 * 60 * 1000);
}
```

**Recovery**:
- Automatic retry with exponential backoff
- Manual renewal via admin API
- Fallback to manual sync button

#### 3. Webhook Processing Errors

**Scenarios**:
- Invalid event data
- Database connection failure
- Parsing errors

**Strategy**:
```typescript
app.post('/api/calendar/webhook', async (req, res) => {
  try {
    // Always respond quickly to Google
    res.status(200).send('OK');
    
    // Process asynchronously
    await processWebhookAsync(req.body, req.headers);
  } catch (error) {
    logger.error('Webhook processing error:', error);
    // Error logged but doesn't affect response
  }
});

async function processWebhookAsync(body, headers) {
  try {
    const events = await fetchChangedEvents();
    for (const event of events) {
      try {
        await processEvent(event);
      } catch (eventError) {
        logger.error(`Failed to process event ${event.id}:`, eventError);
        // Continue processing other events
      }
    }
  } catch (error) {
    logger.error('Async processing error:', error);
    // Log for manual review
  }
}
```

**Recovery**:
- Continue processing remaining events
- Log failed events for manual review
- Retry failed events on next webhook

#### 4. WhatsApp API Errors

**Scenarios**:
- TurboDev API unavailable
- Invalid phone number
- Rate limiting

**Strategy**:
```typescript
async function sendWhatsAppMessage(booking: Booking): Promise<SendResult> {
  try {
    const response = await axios.post(
      process.env.TURBODEV_API_URL,
      {
        to: formatPhoneNumber(booking.phoneNumber),
        message: constructMessage(booking),
        type: 'text'
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.TURBODEV_API_TOKEN}`
        },
        timeout: 10000
      }
    );
    
    return { success: true, messageId: response.data.messageId };
  } catch (error) {
    logger.error('WhatsApp send error:', error);
    // Don't fail booking creation
    return { success: false, error: error.message };
  }
}
```

**Recovery**:
- Booking creation succeeds even if WhatsApp fails
- Log failed messages for manual retry
- Admin can resend messages via UI

#### 5. Database Errors

**Scenarios**:
- Connection timeout
- Constraint violations
- Transaction failures

**Strategy**:
```typescript
async function createOrUpdateBooking(data: BookingData): Promise<Booking> {
  const maxRetries = 3;
  let attempt = 0;
  
  while (attempt < maxRetries) {
    try {
      // Check for duplicate by google_event_id
      const existing = await storage.getBookingByGoogleEventId(data.googleEventId);
      
      if (existing) {
        if (existing.isLocked) {
          logger.info(`Skipping locked booking ${existing.id}`);
          return existing;
        }
        return await storage.updateBooking(existing.id, data);
      }
      
      // Check for duplicate by phone + date + slot
      const duplicate = await storage.getBookingByPhoneDateAndSlot(
        data.phoneNumber,
        data.bookingDate,
        data.timeSlot
      );
      
      if (duplicate) {
        // Update existing booking with google_event_id
        return await storage.updateBooking(duplicate.id, {
          ...data,
          googleEventId: data.googleEventId
        });
      }
      
      // Create new booking
      return await storage.createBooking(data);
      
    } catch (error) {
      attempt++;
      if (attempt >= maxRetries) {
        throw error;
      }
      logger.warn(`Database error, retry ${attempt}/${maxRetries}:`, error);
      await sleep(1000 * attempt); // Exponential backoff
    }
  }
}
```

**Recovery**:
- Retry with exponential backoff
- Log errors for manual intervention
- Maintain data consistency with transactions

### Error Logging Format

```typescript
interface ErrorLog {
  timestamp: Date;
  level: 'error' | 'warn' | 'info';
  component: string;
  operation: string;
  message: string;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
  context?: {
    eventId?: string;
    bookingId?: string;
    channelId?: string;
    [key: string]: any;
  };
}

// Example usage
logger.error('Failed to process calendar event', {
  component: 'EventProcessor',
  operation: 'processEvent',
  context: {
    eventId: event.id,
    summary: event.summary,
    startTime: event.start.dateTime
  },
  error: {
    name: error.name,
    message: error.message,
    stack: error.stack
  }
});
```


## Testing Strategy

### Unit Testing

**Components to Test**:
1. OAuth Manager
   - Token refresh logic
   - Token storage and retrieval
   - Error handling for invalid credentials

2. Watch Manager
   - Channel creation
   - Renewal scheduling
   - Graceful shutdown

3. Event Processor
   - Event parsing (reuse existing tests)
   - Duplicate detection
   - Booking creation/update logic

4. WhatsApp Service
   - Phone number formatting
   - Message construction
   - API error handling

**Test Framework**: Jest with TypeScript

**Example Test**:
```typescript
describe('EventProcessor', () => {
  it('should skip locked bookings', async () => {
    const event = createMockEvent();
    const existingBooking = { id: '123', isLocked: true };
    
    jest.spyOn(storage, 'getBookingByGoogleEventId')
      .mockResolvedValue(existingBooking);
    
    const result = await eventProcessor.processEvent(event);
    
    expect(result.action).toBe('skipped');
    expect(result.bookingId).toBe('123');
  });
});
```

### Integration Testing

**Scenarios**:
1. End-to-end webhook flow
   - Mock Google Calendar notification
   - Verify booking creation
   - Verify WhatsApp message sent

2. Watch channel lifecycle
   - Create channel
   - Verify database storage
   - Trigger renewal
   - Verify old channel stopped

3. Token refresh flow
   - Expire token
   - Trigger API call
   - Verify automatic refresh

**Test Environment**:
- Use test database (PostgreSQL or SQLite)
- Mock external APIs (Google, TurboDev)
- Use ngrok for local webhook testing

### Manual Testing Checklist

- [ ] Create event in Google Calendar
- [ ] Verify webhook received within 3 seconds
- [ ] Verify booking appears in dashboard
- [ ] Verify WhatsApp message sent
- [ ] Test duplicate event handling
- [ ] Test locked booking skip
- [ ] Test watch channel renewal
- [ ] Test graceful shutdown
- [ ] Test error recovery (disconnect database)
- [ ] Test admin API endpoints


## Deployment Considerations

### Environment Variables

```bash
# Google OAuth Configuration
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_REDIRECT_URI=https://yourdomain.com/api/webhooks/booking

# Base URL for webhook (must be HTTPS)
BASE_URL=https://yourdomain.com

# TurboDev WhatsApp API
TURBODEV_API_URL=https://api.turbodev.io/v1/messages
TURBODEV_API_TOKEN=your-turbodev-token

# Feature Flags
CALENDAR_WATCH_ENABLED=true
CALENDAR_SYNC_WINDOW_DAYS=30

# Database
DATABASE_URL=postgresql://user:pass@host:5432/rosae
```

### Production Deployment Steps

1. **Database Migration**
   ```bash
   # Run migration to add new tables and columns
   npm run migrate:up
   ```

2. **Environment Setup**
   - Ensure BASE_URL uses HTTPS
   - Configure TurboDev API credentials
   - Verify Google OAuth tokens are stored

3. **Server Deployment**
   ```bash
   # Build application
   npm run build
   
   # Start server (watch channel initializes automatically)
   npm start
   ```

4. **Verification**
   - Check logs for "Watch channel established successfully"
   - Test webhook endpoint: `curl -X POST https://yourdomain.com/api/calendar/webhook`
   - Create test event in Google Calendar
   - Verify booking appears in dashboard

### Monitoring and Alerts

**Key Metrics**:
- Watch channel status (active/expired)
- Webhook response time (< 3 seconds)
- Event processing success rate
- WhatsApp delivery success rate
- Database query performance

**Alerting Rules**:
- Alert if watch channel expires without renewal
- Alert if webhook response time > 5 seconds
- Alert if event processing fails > 5 times in 1 hour
- Alert if WhatsApp delivery fails > 10 times in 1 hour

**Logging**:
- Use structured JSON logging
- Log levels: DEBUG, INFO, WARN, ERROR
- Include correlation IDs for tracing
- Rotate logs daily

### Rollback Plan

If issues occur after deployment:

1. **Disable Watch Channel**
   ```bash
   # Set environment variable
   CALENDAR_WATCH_ENABLED=false
   
   # Restart server
   pm2 restart rosae-server
   ```

2. **Revert to Manual Sync**
   - Users can still use "Sync from Calendar" button
   - No data loss occurs

3. **Database Rollback**
   ```bash
   # Rollback migration if needed
   npm run migrate:down
   ```

### Performance Optimization

**Database Indexing**:
```sql
-- Optimize booking lookups
CREATE INDEX idx_bookings_phone_date_slot 
  ON bookings(phone_number, booking_date, time_slot);

-- Optimize event ID lookups
CREATE INDEX idx_bookings_google_event_id 
  ON bookings(google_event_id);

-- Optimize watch channel queries
CREATE INDEX idx_watch_channels_active_expiration 
  ON calendar_watch_channels(is_active, expiration);
```

**Caching Strategy**:
- Cache theatre configuration in memory
- Cache sync tokens for 5 minutes
- Use Redis for distributed caching (optional)

**Connection Pooling**:
```typescript
// PostgreSQL connection pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20, // Maximum connections
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});
```

### Security Considerations

**Webhook Validation**:
```typescript
function validateWebhookRequest(headers: Headers): boolean {
  const channelId = headers['x-goog-channel-id'];
  const resourceId = headers['x-goog-resource-id'];
  
  // Verify channel ID matches active channel
  const activeChannel = await storage.getActiveWatchChannel();
  
  return (
    channelId === activeChannel?.channelId &&
    resourceId === activeChannel?.resourceId
  );
}
```

**Token Encryption**:
```typescript
// Encrypt tokens before storing in database
import crypto from 'crypto';

function encryptToken(token: string): string {
  const cipher = crypto.createCipher('aes-256-cbc', process.env.ENCRYPTION_KEY);
  return cipher.update(token, 'utf8', 'hex') + cipher.final('hex');
}

function decryptToken(encrypted: string): string {
  const decipher = crypto.createDecipher('aes-256-cbc', process.env.ENCRYPTION_KEY);
  return decipher.update(encrypted, 'hex', 'utf8') + decipher.final('utf8');
}
```

**Rate Limiting**:
```typescript
import rateLimit from 'express-rate-limit';

const webhookLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // Max 100 requests per minute
  message: 'Too many webhook requests'
});

app.post('/api/calendar/webhook', webhookLimiter, handleWebhook);
```


## API Endpoints

### Admin Endpoints

#### GET /api/admin/calendar/watch/status

**Purpose**: Check current watch channel status

**Authentication**: Required (admin role)

**Response**:
```json
{
  "isActive": true,
  "channelId": "rosae-calendar-watch-1699876543210-abc123",
  "calendarId": "primary",
  "expiresAt": 1699962943210,
  "timeUntilExpiration": 82800000,
  "syncToken": "CPjIyPjIyPjI..."
}
```

#### POST /api/admin/calendar/watch/renew

**Purpose**: Manually renew watch channel

**Authentication**: Required (admin role)

**Response**:
```json
{
  "success": true,
  "message": "Watch channel renewed successfully",
  "newChannelId": "rosae-calendar-watch-1699876600000-xyz789",
  "expiresAt": 1699963000000
}
```

#### POST /api/admin/calendar/watch/stop

**Purpose**: Stop active watch channel

**Authentication**: Required (admin role)

**Response**:
```json
{
  "success": true,
  "message": "Watch channel stopped successfully"
}
```

#### POST /api/admin/calendar/watch/start

**Purpose**: Start new watch channel

**Authentication**: Required (admin role)

**Response**:
```json
{
  "success": true,
  "message": "Watch channel started successfully",
  "channelId": "rosae-calendar-watch-1699876700000-def456",
  "expiresAt": 1699963100000
}
```

#### GET /api/admin/calendar/sync/logs

**Purpose**: Retrieve recent sync operation logs

**Authentication**: Required (admin role)

**Query Parameters**:
- `limit` (optional): Number of logs to retrieve (default: 50)
- `status` (optional): Filter by status (success, error, warning)

**Response**:
```json
{
  "logs": [
    {
      "id": "log-123",
      "timestamp": "2024-11-14T10:30:00Z",
      "operation": "process_event",
      "status": "success",
      "details": "Created booking for John Doe",
      "eventId": "event-abc123",
      "bookingId": "booking-xyz789",
      "durationMs": 245
    }
  ],
  "total": 150
}
```

### Test Endpoints (Development Only)

#### POST /api/test/calendar/webhook

**Purpose**: Simulate Google Calendar webhook notification

**Request Body**:
```json
{
  "kind": "api#channel",
  "id": "test-channel-id",
  "resourceId": "test-resource-id",
  "messageNumber": "1"
}
```

**Response**:
```json
{
  "success": true,
  "message": "Webhook processed",
  "eventsProcessed": 3
}
```

#### POST /api/test/whatsapp/send

**Purpose**: Test WhatsApp message delivery

**Request Body**:
```json
{
  "phoneNumber": "9876543210",
  "bookingId": "booking-123"
}
```

**Response**:
```json
{
  "success": true,
  "messageId": "msg-abc123",
  "message": "WhatsApp message sent successfully"
}
```

## Configuration Management

### Feature Flags

Store in `configurations` table:

```sql
INSERT INTO configurations (key, value) VALUES
  ('calendar_watch_enabled', 'true'),
  ('calendar_sync_window_days', '30'),
  ('whatsapp_enabled', 'true'),
  ('webhook_timeout_seconds', '3');
```

### Runtime Configuration

```typescript
interface SystemConfig {
  calendarWatch: {
    enabled: boolean;
    syncWindowDays: number;
    renewalBufferHours: number;
  };
  whatsapp: {
    enabled: boolean;
    timeoutMs: number;
    retryAttempts: number;
  };
  webhook: {
    timeoutSeconds: number;
    maxEventsPerBatch: number;
  };
}

async function loadConfig(): Promise<SystemConfig> {
  const config = await storage.getConfig();
  
  return {
    calendarWatch: {
      enabled: config.integrationSettings?.calendarWatchEnabled ?? true,
      syncWindowDays: config.integrationSettings?.syncWindowDays ?? 30,
      renewalBufferHours: 1
    },
    whatsapp: {
      enabled: config.integrationSettings?.whatsappEnabled ?? true,
      timeoutMs: 10000,
      retryAttempts: 3
    },
    webhook: {
      timeoutSeconds: 3,
      maxEventsPerBatch: 100
    }
  };
}
```

## Migration Path

### Phase 1: Foundation (Week 1)

- [ ] Create database migrations
- [ ] Implement OAuth Manager
- [ ] Implement Watch Manager
- [ ] Add admin API endpoints

### Phase 2: Core Functionality (Week 2)

- [ ] Implement Webhook Handler
- [ ] Implement Event Processor
- [ ] Integrate with existing parsing logic
- [ ] Add duplicate detection

### Phase 3: WhatsApp Integration (Week 3)

- [ ] Implement WhatsApp Service
- [ ] Create message templates
- [ ] Add error handling
- [ ] Test end-to-end flow

### Phase 4: Testing & Deployment (Week 4)

- [ ] Write unit tests
- [ ] Write integration tests
- [ ] Performance testing
- [ ] Production deployment
- [ ] Monitoring setup

## Success Criteria

The implementation will be considered successful when:

1. **Real-time Sync**: New calendar events appear in dashboard within 3 seconds
2. **WhatsApp Delivery**: Automated messages sent within 5 seconds of booking creation
3. **Reliability**: 99% uptime for watch channel over 30 days
4. **Performance**: Webhook response time < 3 seconds for 95th percentile
5. **Error Rate**: < 1% event processing failures
6. **Zero Data Loss**: All calendar events successfully synced or logged for manual review
7. **Backward Compatibility**: Manual sync button continues to work
8. **Security**: No unauthorized access to webhook endpoint
9. **Monitoring**: All key metrics tracked and alerted
10. **Documentation**: Complete API documentation and runbooks

