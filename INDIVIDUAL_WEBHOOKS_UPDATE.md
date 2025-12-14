# Individual Webhooks Update

## Summary

Updated the reminder system to support **individual webhook URLs** for each reminder type, providing better tracking, customization, and monitoring capabilities.

## What Changed

### 1. Environment Variables

**Before**:
```env
REMINDER_SECRET=your-secret
TURBODEV_API_URL=https://rosa-prodd.onrender.com/api/webhooks/booking
```

**After**:
```env
REMINDER_SECRET=your-secret

# Individual webhook URLs for each type
CONFIRMATION_WEBHOOK_URL=https://rosa-prodd.onrender.com/api/webhooks/confirmation
DAY_BEFORE_WEBHOOK_URL=https://rosa-prodd.onrender.com/api/webhooks/day-before
ONE_HOUR_WEBHOOK_URL=https://rosa-prodd.onrender.com/api/webhooks/one-hour
HALF_HOUR_WEBHOOK_URL=https://rosa-prodd.onrender.com/api/webhooks/half-hour

# Fallback URL (optional)
TURBODEV_API_URL=https://rosa-prodd.onrender.com/api/webhooks/booking
```

### 2. Code Changes

#### Confirmation Service (`server/confirmation-service.ts`)
- Now uses `CONFIRMATION_WEBHOOK_URL` first
- Falls back to `TURBODEV_API_URL` if not set

#### Reminder Service (`server/reminder-service.ts`)
- Added `getWebhookUrlForType()` function
- Each reminder type uses its specific webhook URL:
  - Day-before → `DAY_BEFORE_WEBHOOK_URL`
  - 1-hour → `ONE_HOUR_WEBHOOK_URL`
  - 30-minute → `HALF_HOUR_WEBHOOK_URL`
- Falls back to `TURBODEV_API_URL` if specific URL not set

#### Status Endpoint (`server/reminder-routes.ts`)
- Now shows which webhook URLs are configured
- Helps verify configuration

### 3. New Documentation

Created `WEBHOOK_CONFIGURATION.md` with:
- Complete webhook configuration guide
- Payload format for each type
- Testing instructions
- Troubleshooting tips
- Best practices

## Benefits

### 1. Better Tracking
- Each reminder type goes to its own endpoint
- Easier to track success/failure rates per type
- Better analytics and reporting

### 2. Customization
- Different message templates per type
- Different rate limits per type
- Type-specific error handling

### 3. Debugging
- Easier to identify which reminder type is failing
- Can test each type independently
- Better error isolation

### 4. Flexibility
- Can use same URL for all types (via fallback)
- Can use different URLs for each type
- Can mix and match (some specific, some fallback)

## Migration Guide

### Option 1: Keep Current Setup (No Changes Required)

If you're happy with a single webhook URL:
```env
REMINDER_SECRET=your-secret
TURBODEV_API_URL=https://rosa-prodd.onrender.com/api/webhooks/booking
```

All reminder types will use `TURBODEV_API_URL`. **No code changes needed!**

### Option 2: Use Individual Webhooks

Add specific URLs for each type:
```env
REMINDER_SECRET=your-secret
CONFIRMATION_WEBHOOK_URL=https://your-domain.com/webhooks/confirmation
DAY_BEFORE_WEBHOOK_URL=https://your-domain.com/webhooks/day-before
ONE_HOUR_WEBHOOK_URL=https://your-domain.com/webhooks/one-hour
HALF_HOUR_WEBHOOK_URL=https://your-domain.com/webhooks/half-hour
```

### Option 3: Mix and Match

Use specific URLs for some types, fallback for others:
```env
REMINDER_SECRET=your-secret
CONFIRMATION_WEBHOOK_URL=https://your-domain.com/webhooks/confirmation
# Other types will use fallback
TURBODEV_API_URL=https://your-domain.com/webhooks/reminders
```

## Testing

### 1. Verify Configuration

```bash
curl -X GET http://localhost:5000/api/reminders/status \
  -H "X-ROSAE-SECRET: your-secret"
```

Check the `environment` section:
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

### 2. Test Each Webhook Type

Create test bookings and verify each webhook is called:

```bash
# Check logs for webhook calls
tail -f logs/application.log | grep "Sending.*reminder"

# Expected output:
# 📤 Sending confirmation for booking abc-123 to John Doe
# ✅ confirmation sent successfully for booking abc-123
```

### 3. Verify Correct URLs Are Used

Add temporary logging to see which URL is being used:
```javascript
console.log(`Using webhook URL: ${webhookUrl}`);
```

## Rollback Plan

If you need to rollback to single webhook:

1. Remove individual webhook URLs from `.env`:
   ```env
   # Remove these lines
   # CONFIRMATION_WEBHOOK_URL=...
   # DAY_BEFORE_WEBHOOK_URL=...
   # ONE_HOUR_WEBHOOK_URL=...
   # HALF_HOUR_WEBHOOK_URL=...
   ```

2. Keep only:
   ```env
   REMINDER_SECRET=your-secret
   TURBODEV_API_URL=https://rosa-prodd.onrender.com/api/webhooks/booking
   ```

3. Restart application

The system will automatically fall back to using `TURBODEV_API_URL` for all types.

## Backward Compatibility

✅ **Fully backward compatible!**

- If individual webhook URLs are not set, system uses `TURBODEV_API_URL`
- If `TURBODEV_API_URL` is not set, uses default URL
- No breaking changes to existing deployments
- Existing configurations continue to work without modification

## Example TurboDev Setup

If you're using TurboDev, you can create separate webhook endpoints:

### In TurboDev Dashboard:

1. **Confirmation Webhook**
   - Name: "Rosae Booking Confirmation"
   - URL: Copy and use as `CONFIRMATION_WEBHOOK_URL`
   - Template: Confirmation message template

2. **Day-Before Webhook**
   - Name: "Rosae Day-Before Reminder"
   - URL: Copy and use as `DAY_BEFORE_WEBHOOK_URL`
   - Template: Day-before message template

3. **1-Hour Webhook**
   - Name: "Rosae 1-Hour Reminder"
   - URL: Copy and use as `ONE_HOUR_WEBHOOK_URL`
   - Template: 1-hour message template

4. **30-Minute Webhook**
   - Name: "Rosae 30-Minute Reminder"
   - URL: Copy and use as `HALF_HOUR_WEBHOOK_URL`
   - Template: 30-minute message template

## Monitoring

### Track Each Webhook Type

```bash
# Day-before reminders
curl -X POST http://localhost:5000/api/reminders/day-before \
  -H "X-ROSAE-SECRET: your-secret"

# Check response
{
  "success": true,
  "type": "day_before_reminder",
  "processed": 5,
  "failed": 0
}
```

### Monitor Webhook Health

Set up monitoring for each webhook URL:
- Response time
- Success rate
- Error rate
- Throughput

## Support

For questions or issues:
1. Check `WEBHOOK_CONFIGURATION.md` for detailed guide
2. Verify environment variables are set correctly
3. Test each webhook URL independently
4. Check application logs for errors

---

**Individual webhooks are now configured and ready to use!** 🎉
