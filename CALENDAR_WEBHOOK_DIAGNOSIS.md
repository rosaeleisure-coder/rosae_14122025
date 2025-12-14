# Calendar Webhook Real-Time Sync - Diagnosis & Fix

## Your Question
> "When a booking is taken from Google Calendar, should it automatically appear in the bookings page? Manual sync works, but real-time webhooks don't."

## Answer: YES, It Should Work Automatically!

The real-time calendar watch feature **IS implemented** in your code, but it's **NOT working** because of configuration issues.

## Current Status

### ✅ What's Working
- Manual sync button works
- Calendar API integration works
- Webhook handler code exists
- Database tables for watch channels exist

### ❌ What's NOT Working
- Real-time webhooks from Google Calendar
- Automatic booking creation when calendar events change

## Root Causes

### Problem 1: Missing BASE_URL in .env
Your `.env` has:
```env
PUBLIC_BASE_URL=https://localhost:5000  ❌ Wrong variable name
```

But the code looks for:
```env
BASE_URL=https://your-ngrok-url.ngrok-free.app  ✅ Correct
```

### Problem 2: localhost URL Won't Work
```env
PUBLIC_BASE_URL=https://localhost:5000  ❌ Not accessible from internet
```

Google Calendar can't send webhooks to `localhost` - it needs a public HTTPS URL.

### Problem 3: Watch Channel Not Established
When you start the server, you see:
```
⚠️  Calendar watch requires HTTPS webhook URL. Skipping in development.
```

This means the watch channel was never set up, so Google doesn't know where to send webhooks.

## How It Should Work

### Real-Time Flow (When Working)
```
1. User creates event in Google Calendar
   ↓
2. Google Calendar detects change
   ↓
3. Google sends webhook to: https://your-ngrok-url.ngrok-free.app/api/calendar/webhook
   ↓
4. Your server receives webhook
   ↓
5. Server fetches event details
   ↓
6. Server creates booking in database
   ↓
7. Booking appears in your app automatically ✅
```

### Manual Sync Flow (Currently Working)
```
1. User clicks "Sync from Calendar" button
   ↓
2. Your server fetches all events from Google Calendar
   ↓
3. Server processes events and creates bookings
   ↓
4. Bookings appear in your app ✅
```

## The Fix

### Step 1: Set Up ngrok (Required for Local Testing)

#### Install ngrok
1. Download from: https://ngrok.com/download
2. Extract to `C:\ngrok\`
3. Sign up at: https://dashboard.ngrok.com/signup
4. Get auth token from: https://dashboard.ngrok.com/get-started/your-authtoken
5. Run: `ngrok config add-authtoken YOUR_TOKEN`

#### Start ngrok
Open a new terminal:
```cmd
cd C:\ngrok
ngrok http 5000
```

You'll see:
```
Forwarding    https://abc123.ngrok-free.app -> http://localhost:5000
```

Copy that HTTPS URL!

### Step 2: Update Your .env File

Add this line (replace with your actual ngrok URL):
```env
BASE_URL=https://abc123.ngrok-free.app
```

**Important:** 
- Use `BASE_URL` not `PUBLIC_BASE_URL`
- No trailing slash
- Must be HTTPS
- Must be your actual ngrok URL

### Step 3: Restart Your Server

```cmd
Ctrl+C
npm run dev
```

### Step 4: Verify Watch Channel is Established

Check your server logs. You should see:
```
Setting up Google Calendar watch channel...
Watch channel established successfully: {
  channelId: 'rosae-calendar-watch-...',
  resourceId: '...',
  expiration: '...'
}
✅ Google Calendar watch initialized successfully
```

If you see this, webhooks are now active!

### Step 5: Test Real-Time Sync

1. Go to Google Calendar
2. Create a new event:
   - **Title:** Test Customer
   - **Description:** 9876543210
   - **Time:** Any future time

3. Watch your server logs:
```
📥 Received calendar webhook notification
Processing calendar event: evt_abc123
✅ Created booking: Test Customer - 9876543210
```

4. Check your bookings page - the booking should appear automatically!

## Verification Checklist

After following the fix:

- [ ] ngrok is running in a separate terminal
- [ ] BASE_URL in .env matches your ngrok HTTPS URL
- [ ] Server restarted after updating .env
- [ ] Server logs show "Calendar watch channel established successfully"
- [ ] No "Skipping in development" warning
- [ ] Creating a calendar event triggers webhook
- [ ] Booking appears automatically in your app

## Understanding the Difference

### Manual Sync
- **Trigger:** You click a button
- **Action:** Fetches ALL events from calendar
- **Speed:** Slower (fetches everything)
- **Use case:** Initial setup, bulk sync, troubleshooting

### Real-Time Webhooks (After Fix)
- **Trigger:** Calendar event changes
- **Action:** Google notifies your server immediately
- **Speed:** Instant (< 3 seconds)
- **Use case:** Normal operation, automatic sync

## Monitoring Real-Time Webhooks

### 1. ngrok Dashboard
Open: http://127.0.0.1:4040

You'll see every webhook request:
```
POST /api/calendar/webhook
Status: 200 OK
Headers:
  X-Goog-Channel-ID: rosae-calendar-watch-...
  X-Goog-Resource-State: exists
```

### 2. Server Logs
Watch Terminal 1 for:
```
Received calendar webhook: {
  channelId: 'rosae-calendar-watch-...',
  resourceState: 'exists'
}
Processing webhook asynchronously...
Fetched 1 changed events
Webhook processing complete: 1 processed, 0 failed
```

### 3. Database Logs
Check `calendar_sync_logs` table:
```sql
SELECT * FROM calendar_sync_logs 
ORDER BY timestamp DESC 
LIMIT 10;
```

## Common Issues After Fix

### Issue: "Webhook from unknown channel"
**Cause:** Watch channel expired or was stopped
**Fix:** Restart server to re-establish watch channel

### Issue: Webhooks arrive but no booking created
**Cause:** Event format doesn't match expected pattern
**Fix:** Check event has:
- Title (customer name)
- Description with 10-digit phone number
- Valid time slot

### Issue: ngrok URL changed
**Cause:** Free ngrok URLs change on restart
**Fix:** 
1. Copy new ngrok URL
2. Update BASE_URL in .env
3. Restart server

## Production Deployment

When you deploy to production:

1. Your server will have a real domain (e.g., `https://rosae.com`)
2. Update .env:
   ```env
   BASE_URL=https://rosae.com
   ```
3. No ngrok needed!
4. Webhooks work automatically

## Google Cloud Console Configuration

You mentioned adding redirect URIs. For webhooks, you need:

### Required in Google Cloud Console

1. **Enable Google Calendar API**
   - Go to: https://console.cloud.google.com/apis/library
   - Search: "Google Calendar API"
   - Click "Enable"

2. **OAuth Consent Screen**
   - Add your email as test user
   - Add scopes:
     - `https://www.googleapis.com/auth/calendar.readonly`
     - `https://www.googleapis.com/auth/calendar.events`

3. **Authorized Redirect URIs**
   These are for OAuth login, NOT webhooks:
   ```
   http://localhost:5000/api/auth/google/callback
   https://your-production-domain.com/api/auth/google/callback
   ```

4. **Webhook URL** (No configuration needed in console!)
   - Webhooks are registered programmatically by your code
   - The watch channel setup sends the webhook URL to Google
   - Google validates it can reach the URL
   - If validation succeeds, webhooks start flowing

## Testing Without ngrok (Alternative)

If you can't use ngrok, you can:

### Option 1: Deploy to a Test Server
- Deploy to Vercel, Railway, or Render
- Get a real HTTPS URL
- Set BASE_URL to that URL
- Test with real webhooks

### Option 2: Use Manual Sync Only
- Keep using the "Sync from Calendar" button
- Set up a cron job to sync every 5 minutes
- Not real-time, but works without webhooks

### Option 3: Paid ngrok Plan
- Get a static domain ($8/month)
- Never update BASE_URL again
- Better for continuous development

## Summary

**Your real-time calendar sync IS implemented, but NOT active because:**

1. ❌ BASE_URL not set in .env (you have PUBLIC_BASE_URL instead)
2. ❌ URL points to localhost (not accessible from internet)
3. ❌ Watch channel never established (skipped due to above issues)

**To fix:**

1. ✅ Install and start ngrok
2. ✅ Add `BASE_URL=https://your-ngrok-url.ngrok-free.app` to .env
3. ✅ Restart server
4. ✅ Verify watch channel established in logs
5. ✅ Test by creating calendar event

**After fix, bookings will appear automatically when calendar events are created/updated!**

## Next Steps

1. Read `START_HERE_NGROK.md` for detailed ngrok setup
2. Follow the fix steps above
3. Test with a calendar event
4. Celebrate when it works automatically! 🎉

## Need Help?

If you're still having issues after following this guide:
1. Check both terminals are running (server + ngrok)
2. Verify BASE_URL matches ngrok URL exactly
3. Look at ngrok dashboard (http://127.0.0.1:4040)
4. Check server logs for errors
5. Verify Google Calendar API is enabled
