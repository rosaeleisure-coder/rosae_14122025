# TurboDev Webhook Integration

## Overview

All booking data is now automatically sent to your TurboDev webhook whenever a booking is created or updated.

## What's Implemented

### Automatic Webhook Calls

**When a booking is created:**
- ✅ All booking data is sent to TurboDev webhook
- ✅ Event type: `booking.created`
- ✅ Includes all fields from the bookings table

**When a booking is updated:**
- ✅ Updated booking data is sent to TurboDev webhook
- ✅ Event type: `booking.updated`
- ✅ Includes all current field values

### Data Sent to TurboDev

Every webhook payload includes:

```json
{
  "event": "booking.created" or "booking.updated",
  "timestamp": "2024-11-15T10:30:00.000Z",
  "data": {
    // Booking identification
    "bookingId": "uuid",
    "action": "created" or "updated",
    
    // Customer information
    "customerName": "John Doe",
    "phoneNumber": "9876543210",
    "age": 25,
    "repeatCount": 0,
    
    // Booking details
    "theatreName": "Theatre 1",
    "timeSlot": "2:00 PM - 3:00 PM",
    "bookingDate": "2024-11-16",
    "guests": 4,
    
    // Payment information
    "totalAmount": 2000,
    "cashAmount": 1000,
    "upiAmount": 1000,
    "snacksAmount": 500,
    "snacksCash": 200,
    "snacksUpi": 300,
    
    // Status flags
    "visited": true,
    "visitedReason": null,
    "visitedDescription": null,
    "isEighteenPlus": true,
    "eighteenPlusReason": null,
    "eighteenPlusDescription": null,
    
    // Refund information
    "refundStatus": "none",
    "refundAmount": 0,
    "refundReason": null,
    "refundedAt": null,
    
    // Additional flags
    "reviewFlag": false,
    "cdlCompleted": false,
    "isLocked": false,
    
    // Metadata
    "googleEventId": "evt_abc123",
    "createdAt": "2024-11-15T10:30:00.000Z",
    "updatedAt": "2024-11-15T10:30:00.000Z"
  }
}
```

## Configuration

### Current Setup

Your `.env` file already has:

```env
TURBODEV_API_URL=https://api.turbodev.ai/api/organizations/68c25929450ec2ea1f50af71/integrations/genericWebhook/69173c6e0733b0252f07b7fa/webhook
TURBODEV_API_TOKEN=none
```

### Configuration Options

**TURBODEV_API_URL** (Required)
- The webhook endpoint URL
- Currently configured ✅

**TURBODEV_API_TOKEN** (Optional)
- Set to `none` if no authentication required
- Set to your actual token if TurboDev requires authentication
- If set, will be sent as `Authorization: Bearer YOUR_TOKEN`

## How It Works

### 1. Booking Created

```
User creates booking
    ↓
Booking saved to database
    ↓
TurboDev webhook called automatically
    ↓
Webhook payload sent with event: "booking.created"
    ↓
TurboDev receives booking data
```

### 2. Booking Updated

```
User updates booking
    ↓
Booking updated in database
    ↓
TurboDev webhook called automatically
    ↓
Webhook payload sent with event: "booking.updated"
    ↓
TurboDev receives updated booking data
```

### 3. Calendar Sync

```
Calendar event created
    ↓
Webhook received from Google
    ↓
Booking created in database
    ↓
TurboDev webhook called automatically ✅
    ↓
TurboDev receives booking data
```

## Error Handling

### Webhook Failures Don't Block Bookings

If the TurboDev webhook fails:
- ✅ Booking is still created/updated successfully
- ✅ Error is logged to console
- ✅ User experience is not affected
- ❌ Webhook data is not retried (fire-and-forget)

### Logs

**Success:**
```
📤 Sending booking to TurboDev webhook: created - John Doe
✅ Booking sent to TurboDev successfully: booking-id-123
```

**Failure:**
```
📤 Sending booking to TurboDev webhook: created - John Doe
❌ Error sending booking to TurboDev: Connection timeout
```

## Testing

### Test the Webhook

You can test if TurboDev webhook is reachable:

```typescript
import { testTurboDevWebhook } from './server/turbodev-webhook-service';

const result = await testTurboDevWebhook();
console.log(result);
// { configured: true, reachable: true }
```

### Manual Test

Create a test booking and check your TurboDev dashboard to see if the data arrives.

### Check Logs

Watch your server logs when creating/updating bookings:

```
📤 Sending booking to TurboDev webhook: created - Test Customer
✅ Booking sent to TurboDev successfully: abc-123-def
```

## Monitoring

### Server Logs

All webhook calls are logged:
- 📤 When webhook is being sent
- ✅ When webhook succeeds
- ❌ When webhook fails (with error details)

### TurboDev Dashboard

Check your TurboDev dashboard to see:
- Incoming webhook requests
- Payload data
- Success/failure status

## Troubleshooting

### Webhook Not Sending

**Check:**
1. ✅ TURBODEV_API_URL is set in .env
2. ✅ Server is running
3. ✅ Bookings are being created

**Debug:**
- Look for `📤 Sending booking to TurboDev webhook` in logs
- If not present, webhook service is not being called
- Check storage.ts has the webhook integration

### Webhook Failing

**Common Issues:**

1. **Connection Timeout**
   - TurboDev endpoint is unreachable
   - Check URL is correct
   - Check network connectivity

2. **HTTP 401 Unauthorized**
   - Authentication required
   - Set TURBODEV_API_TOKEN in .env

3. **HTTP 400 Bad Request**
   - Payload format issue
   - Check TurboDev expects the current format

4. **HTTP 500 Server Error**
   - TurboDev internal error
   - Check TurboDev dashboard for details

### Disable Webhook

To temporarily disable TurboDev webhook:

```env
# Comment out or remove TURBODEV_API_URL
# TURBODEV_API_URL=https://...
```

Restart server. Webhooks will be skipped.

## Bulk Operations

### Send Multiple Bookings

If you need to send existing bookings to TurboDev:

```typescript
import { sendBulkBookingsToTurboDev } from './server/turbodev-webhook-service';

const bookings = await storage.listBookings({ /* filters */ });
const result = await sendBulkBookingsToTurboDev(bookings.rows);
console.log(`Sent: ${result.sent}, Failed: ${result.failed}`);
```

## Security

### Data Privacy

All booking data is sent to TurboDev, including:
- Customer names
- Phone numbers
- Payment amounts
- Personal information

**Ensure:**
- TurboDev webhook URL is secure (HTTPS)
- You trust TurboDev with this data
- You comply with privacy regulations

### Authentication

If TurboDev requires authentication:

```env
TURBODEV_API_TOKEN=your-secret-token-here
```

Token is sent as: `Authorization: Bearer your-secret-token-here`

## Files Created

1. **server/turbodev-webhook-service.ts** - Webhook service
2. **TURBODEV_WEBHOOK_INTEGRATION.md** - This documentation

## Files Modified

1. **server/storage.ts** - Added webhook calls to:
   - `createBooking()` - Sends on booking creation
   - `updateBooking()` - Sends on booking update

## Summary

✅ All bookings automatically sent to TurboDev  
✅ Both create and update events supported  
✅ Complete booking data included  
✅ Error handling prevents booking failures  
✅ Logging for monitoring  
✅ Works with calendar sync  

**No additional configuration needed!** Webhooks are active now.

## Next Steps

1. Create a test booking
2. Check server logs for webhook success
3. Verify data arrives in TurboDev dashboard
4. Monitor for any errors

---

**Your bookings are now automatically synced to TurboDev!** 🎉
