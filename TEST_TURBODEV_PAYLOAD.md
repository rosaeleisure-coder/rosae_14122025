# Test TurboDev Webhook Payload

## What Changed

Updated the TurboDev webhook service to send **ALL booking fields** every time, not just selected fields.

### Key Changes:

1. **Explicit field mapping** - All known fields are explicitly included
2. **Spread operator** - `...booking` ensures ALL fields are included, even new ones
3. **Better logging** - Shows how many fields are being sent

## Complete Payload Structure

Every webhook now sends:

```json
{
  "event": "booking.created" or "booking.updated",
  "timestamp": "2024-11-15T10:30:00.000Z",
  "data": {
    // Identification
    "id": "booking-uuid",
    "bookingId": "booking-uuid",
    "action": "created" or "updated",
    
    // Customer Information
    "customerName": "John Doe",
    "phoneNumber": "9876543210",
    "age": 25,
    "repeatCount": 0,
    
    // Booking Details
    "theatreName": "Theatre 1",
    "timeSlot": "2:00 PM - 3:00 PM",
    "bookingDate": "2024-11-16",
    "guests": 4,
    
    // Payment Information (ALL fields)
    "totalAmount": 2000,
    "cashAmount": 1000,
    "upiAmount": 1000,
    "snacksAmount": 500,
    "snacksCash": 200,
    "snacksUpi": 300,
    
    // Status Flags (ALL fields)
    "visited": true,
    "visitedReason": null,
    "visitedDescription": null,
    "isEighteenPlus": true,
    "eighteenPlusReason": null,
    "eighteenPlusDescription": null,
    
    // Refund Information (ALL fields)
    "refundStatus": "none",
    "refundAmount": 0,
    "refundReason": null,
    "refundedAt": null,
    "refundRequestedBy": null,
    "refundApprovedBy": null,
    
    // Additional Flags (ALL fields)
    "reviewFlag": false,
    "cdlLinkId": null,
    "cdlCompleted": false,
    "cdlSubmissionId": null,
    "isLocked": false,
    
    // Metadata (ALL fields)
    "googleEventId": "evt_abc123",
    "createdBy": "user-id",
    "createdAt": "2024-11-15T10:30:00.000Z",
    "updatedAt": "2024-11-15T10:30:00.000Z",
    
    // PLUS: All other fields from the booking object
    // The spread operator (...booking) ensures nothing is missed
  }
}
```

## Testing

### 1. Restart Your Server

```cmd
Ctrl+C
npm run dev
```

### 2. Create a Test Booking

Create any booking through your app or calendar sync.

### 3. Check Server Logs

You should see:
```
📤 Sending booking to TurboDev webhook: created - Customer Name
   Booking ID: abc-123-def
   Fields: 35 total fields
✅ Booking sent to TurboDev successfully: abc-123-def
```

The "Fields: X total fields" shows how many fields are being sent.

### 4. Check TurboDev Dashboard

Log into TurboDev and inspect the webhook payload. You should see ALL booking fields.

## Verify Complete Data

### What You Should See in TurboDev:

Every webhook should include:
- ✅ All customer fields (name, phone, age, repeat count)
- ✅ All booking fields (theatre, time, date, guests)
- ✅ All payment fields (total, cash, UPI, snacks breakdown)
- ✅ All status fields (visited, 18+, reasons, descriptions)
- ✅ All refund fields (status, amount, reason, dates, approvers)
- ✅ All flag fields (review, CDL, locked)
- ✅ All metadata (IDs, timestamps, creators)

### Compare Payloads

**Before (Minimal):**
```json
{
  "event": "booking.created",
  "data": {
    "customerName": "John Doe",
    "phoneNumber": "9876543210",
    // Only a few fields...
  }
}
```

**After (Complete):**
```json
{
  "event": "booking.created",
  "data": {
    "id": "...",
    "customerName": "John Doe",
    "phoneNumber": "9876543210",
    "age": 25,
    "repeatCount": 0,
    "theatreName": "Theatre 1",
    "timeSlot": "2:00 PM - 3:00 PM",
    "bookingDate": "2024-11-16",
    "guests": 4,
    "totalAmount": 2000,
    "cashAmount": 1000,
    "upiAmount": 1000,
    "snacksAmount": 500,
    "snacksCash": 200,
    "snacksUpi": 300,
    "visited": true,
    "visitedReason": null,
    "visitedDescription": null,
    "isEighteenPlus": true,
    "eighteenPlusReason": null,
    "eighteenPlusDescription": null,
    "refundStatus": "none",
    "refundAmount": 0,
    "refundReason": null,
    "refundedAt": null,
    "refundRequestedBy": null,
    "refundApprovedBy": null,
    "reviewFlag": false,
    "cdlLinkId": null,
    "cdlCompleted": false,
    "cdlSubmissionId": null,
    "isLocked": false,
    "googleEventId": "evt_abc123",
    "createdBy": "user-id",
    "createdAt": "2024-11-15T10:30:00.000Z",
    "updatedAt": "2024-11-15T10:30:00.000Z"
    // ALL fields included!
  }
}
```

## Debugging

### Check What's Being Sent

The server logs now show:
```
📤 Sending booking to TurboDev webhook: created - Customer Name
   Booking ID: abc-123
   Fields: 35 total fields
```

If you see "Fields: 35 total fields" (or similar high number), all data is being sent.

### If Still Seeing Minimal Data

1. **Check TurboDev is receiving the full payload**
   - Log into TurboDev dashboard
   - Inspect the webhook request
   - Check the JSON payload

2. **Check server logs for errors**
   ```
   ❌ Error sending booking to TurboDev: [error details]
   ```

3. **Verify booking object has all fields**
   - The booking object from database should have all fields
   - Check storage.ts returns complete booking data

## Troubleshooting

### "Only seeing a few fields"

**Possible causes:**
1. TurboDev is filtering/transforming the payload
2. Network issue truncating the payload
3. Booking object missing fields

**Solutions:**
1. Check TurboDev dashboard raw payload
2. Check server logs for complete field count
3. Verify database has all columns

### "Different fields each time"

This should NOT happen now. The spread operator `...booking` ensures ALL fields are sent every time.

If you still see this:
1. Check server logs show consistent field count
2. Verify TurboDev isn't caching/deduplicating
3. Check database returns consistent data

## Summary

✅ **Updated webhook service** to send ALL fields  
✅ **Explicit field mapping** for known fields  
✅ **Spread operator** to catch any missed fields  
✅ **Better logging** to show field count  
✅ **Consistent payload** every time  

## Next Steps

1. **Restart server** to apply changes
2. **Create test booking** to trigger webhook
3. **Check server logs** for field count
4. **Verify in TurboDev** that all fields arrive
5. **Compare with previous payload** to confirm improvement

---

**All booking fields are now sent every time!** 🎉
