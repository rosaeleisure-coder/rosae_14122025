# Webhook Configuration Guide

## Overview

The reminder system uses separate webhook URLs for each reminder type, allowing you to:
- Track each reminder type independently
- Use different message templates per type
- Apply different rate limits per type
- Monitor and debug each type separately

## Environment Variables

### Required

```env
REMINDER_SECRET=your-secure-secret-here
```

### Individual Webhook URLs (Recommended)

```env
# Confirmation webhook (sent immediately when booking is created)
CONFIRMATION_WEBHOOK_URL=https://rosa-prodd.onrender.com/api/webhooks/confirmation

# Day-before reminder webhook (sent daily at 12 PM for tomorrow's bookings)
DAY_BEFORE_WEBHOOK_URL=https://rosa-prodd.onrender.com/api/webhooks/day-before

# 1-hour reminder webhook (sent every 5 minutes for shows in 55-65 minutes)
ONE_HOUR_WEBHOOK_URL=https://rosa-prodd.onrender.com/api/webhooks/one-hour

# 30-minute reminder webhook (sent every 5 minutes for shows in 25-35 minutes)
HALF_HOUR_WEBHOOK_URL=https://rosa-prodd.onrender.com/api/webhooks/half-hour
```

### Fallback URL (Optional)

```env
# Used if individual webhook URLs are not set
TURBODEV_API_URL=https://rosa-prodd.onrender.com/api/webhooks/booking
```

## Webhook Payload Format

All webhooks receive the same payload format:

```json
{
  "type": "confirmation" | "day_before_reminder" | "hour_reminder" | "half_hour_reminder",
  "booking_id": "abc-123-def-456",
  "customer_name": "John Doe",
  "customer_phone": "9876543210",
  "theatre_name": "Screen-1",
  "booking_date": "2024-11-16",
  "booking_time": "15:00",
  "total_amount": 2000,
  "message": "Full reminder message text..."
}
```

## Webhook Type Details

### 1. Confirmation Webhook

**Type**: `confirmation`  
**Trigger**: Immediately when booking is created  
**URL**: `CONFIRMATION_WEBHOOK_URL`  
**Message Example**:
```
Hi John Doe, your booking at Screen-1 is confirmed for 16/11/2024 at 3:00 PM. Total: ₹2000. Thank you! - Rosae
```

### 2. Day-Before Reminder Webhook

**Type**: `day_before_reminder`  
**Trigger**: Daily at 12:00 PM Asia/Kolkata  
**URL**: `DAY_BEFORE_WEBHOOK_URL`  
**Message Example**:
```
Hi John Doe, this is a reminder that your show at Screen-1 is booked for tomorrow at 3:00 PM. Please arrive 10 minutes early. - Rosae
```

### 3. 1-Hour Reminder Webhook

**Type**: `hour_reminder`  
**Trigger**: Every 5 minutes (for shows in 55-65 minutes)  
**URL**: `ONE_HOUR_WEBHOOK_URL`  
**Message Example**:
```
Reminder: Your show at Screen-1 starts in about 1 hour at 3:00 PM. See you soon! - Rosae
```

### 4. 30-Minute Reminder Webhook

**Type**: `half_hour_reminder`  
**Trigger**: Every 5 minutes (for shows in 25-35 minutes)  
**URL**: `HALF_HOUR_WEBHOOK_URL`  
**Message Example**:
```
Reminder: Your show at Screen-1 starts in about 30 minutes at 3:00 PM. We're excited to host you! - Rosae
```

## Configuration Examples

### Example 1: All Separate Webhooks

```env
REMINDER_SECRET=abc123xyz789
CONFIRMATION_WEBHOOK_URL=https://api.turbodev.ai/org/123/webhook/confirmation
DAY_BEFORE_WEBHOOK_URL=https://api.turbodev.ai/org/123/webhook/day-before
ONE_HOUR_WEBHOOK_URL=https://api.turbodev.ai/org/123/webhook/one-hour
HALF_HOUR_WEBHOOK_URL=https://api.turbodev.ai/org/123/webhook/half-hour
```

### Example 2: Using Fallback for Some Types

```env
REMINDER_SECRET=abc123xyz789
CONFIRMATION_WEBHOOK_URL=https://api.turbodev.ai/org/123/webhook/confirmation
# Day-before, 1-hour, and 30-minute will use fallback
TURBODEV_API_URL=https://api.turbodev.ai/org/123/webhook/reminders
```

### Example 3: All Using Same Webhook

```env
REMINDER_SECRET=abc123xyz789
# All reminder types will use this URL
TURBODEV_API_URL=https://api.turbodev.ai/org/123/webhook/all
```

## Testing Individual Webhooks

### Test Confirmation Webhook

```bash
curl -X POST http://localhost:5000/api/test/confirmation \
  -H "Content-Type: application/json" \
  -d '{
    "booking_id": "test-123",
    "customer_name": "Test User",
    "customer_phone": "9876543210",
    "theatre_name": "Screen-1",
    "booking_date": "2024-11-16",
    "booking_time": "15:00",
    "total_amount": 2000
  }'
```

### Verify Webhook URLs

Check which URLs are configured:

```bash
curl -X GET http://localhost:5000/api/reminders/status \
  -H "X-ROSAE-SECRET: your-secret-here"
```

Response includes:
```json
{
  "environment": {
    "reminder_secret_configured": true,
    "turbodev_url_configured": true,
    "confirmation_webhook_configured": true,
    "day_before_webhook_configured": true,
    "one_hour_webhook_configured": true,
    "half_hour_webhook_configured": true
  }
}
```

## Webhook Response Handling

### Expected Response

Your webhook endpoint should return:
- **Status Code**: 200, 201, or 204
- **Body**: Any valid JSON (optional)

### Error Handling

If webhook returns:
- **4xx/5xx**: Logged as error, reminder flag NOT updated
- **Timeout (>10s)**: Logged as error, reminder flag NOT updated
- **Network error**: Logged as error, reminder flag NOT updated

## Monitoring Webhooks

### Check Webhook Calls

```bash
# View application logs
tail -f logs/application.log | grep "Sending.*reminder"

# Expected output:
# 📤 Sending confirmation for booking abc-123 to John Doe
# ✅ confirmation sent successfully for booking abc-123
```

### Track Success Rates

```bash
# Get reminder statistics
curl -X GET https://your-domain.com/api/reminders/status \
  -H "X-ROSAE-SECRET: your-secret-here"
```

## Troubleshooting

### Issue: Webhook not being called

**Check**:
1. Environment variable is set correctly
2. URL is accessible from your server
3. No firewall blocking outbound requests

**Debug**:
```bash
# Test webhook URL directly
curl -X POST $CONFIRMATION_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{"type":"test","message":"test"}'
```

### Issue: Webhook returning errors

**Check**:
1. Webhook endpoint is running
2. Payload format is correct
3. Authentication (if required)

**Debug**:
- Check webhook service logs
- Verify payload structure
- Test with Postman or similar tool

### Issue: Wrong webhook being called

**Check**:
1. Environment variables are set correctly
2. No typos in variable names
3. Application was restarted after changing .env

**Verify**:
```bash
# Check which URLs are configured
node -e "console.log({
  confirmation: process.env.CONFIRMATION_WEBHOOK_URL,
  dayBefore: process.env.DAY_BEFORE_WEBHOOK_URL,
  oneHour: process.env.ONE_HOUR_WEBHOOK_URL,
  halfHour: process.env.HALF_HOUR_WEBHOOK_URL,
  fallback: process.env.TURBODEV_API_URL
})"
```

## Security Considerations

1. **Use HTTPS**: All webhook URLs should use HTTPS
2. **Validate Responses**: Check webhook response status codes
3. **Timeout Protection**: 10-second timeout prevents hanging
4. **Rate Limiting**: 100ms delay between calls
5. **Error Logging**: All failures are logged for audit

## Best Practices

1. **Use Separate Webhooks**: Better tracking and debugging
2. **Monitor Each Type**: Set up alerts per webhook type
3. **Test Thoroughly**: Test each webhook URL before production
4. **Document URLs**: Keep a record of which URL is used for what
5. **Version Your Webhooks**: Use versioned URLs (e.g., /v1/webhook/confirmation)

---

**Your webhooks are now configured for maximum flexibility!** 🎉
