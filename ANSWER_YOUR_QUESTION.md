# Answer: Should Bookings Appear Automatically?

## Your Question
> "When a booking is taken from Google Calendar, should bookings automatically be listed in all bookings page? Or should I press sync from calendar?"

## Short Answer
**YES! Bookings SHOULD appear automatically** when you create/update calendar events. You should NOT need to press "Sync from Calendar" every time.

## Current Situation

### What's Happening Now ❌
1. You create a calendar event
2. Nothing happens automatically
3. You have to click "Sync from Calendar" button
4. Then bookings appear

### What SHOULD Happen ✅
1. You create a calendar event
2. Google sends webhook to your server (within 3 seconds)
3. Booking appears automatically in your app
4. No button clicking needed!

## Why It's Not Working

Your real-time webhook feature **IS implemented** in the code, but it's **NOT active** because:

### Problem 1: Wrong Environment Variable
Your `.env` file has:
```env
PUBLIC_BASE_URL=https://localhost:5000  ❌
```

But the code looks for:
```env
BASE_URL=https://your-ngrok-url.ngrok-free.app  ✅
```

### Problem 2: localhost Can't Receive Webhooks
Google Calendar can't send webhooks to `localhost` - it needs a public HTTPS URL accessible from the internet.

### Problem 3: Watch Channel Never Established
When you start your server, you see:
```
⚠️  Calendar watch requires HTTPS webhook URL. Skipping in development.
```

This means Google was never told where to send webhooks, so it doesn't send any!

## The Solution

You need to use **ngrok** to expose your local server to the internet:

### Quick Fix Steps

1. **Install ngrok** (one-time)
   - Download: https://ngrok.com/download
   - Sign up for free account
   - Configure: `ngrok config add-authtoken YOUR_TOKEN`

2. **Start ngrok** (every dev session)
   ```cmd
   ngrok http 5000
   ```
   Copy the HTTPS URL (e.g., `https://abc123.ngrok-free.app`)

3. **Update .env**
   ```env
   BASE_URL=https://abc123.ngrok-free.app
   ```

4. **Restart server**
   ```cmd
   Ctrl+C
   npm run dev
   ```

5. **Verify** - Look for:
   ```
   ✅ Google Calendar watch initialized successfully
   ```

## After the Fix

### Real-Time Sync (Automatic) ✅
```
Create calendar event → Webhook arrives → Booking appears (3 seconds)
```

### Manual Sync (Backup) ✅
```
Click "Sync from Calendar" → Fetches all events → Bookings appear
```

Both will work, but you'll primarily use real-time sync!

## About Your Google Cloud Console Setup

You mentioned adding "Authorised redirect URIs" - that's correct for OAuth login, but webhooks work differently:

### OAuth Redirect URIs (For Login)
These are configured in Google Cloud Console:
```
http://localhost:5000/api/auth/google/callback
https://your-domain.com/api/auth/google/callback
```

### Webhook URLs (For Real-Time Sync)
These are NOT configured in Google Cloud Console. Instead:
1. Your code registers the webhook URL programmatically
2. When you start the server, it tells Google: "Send webhooks to this URL"
3. Google validates it can reach the URL
4. If successful, webhooks start flowing

That's why you need ngrok - so Google can validate and reach your webhook URL!

## Testing Real-Time Sync

After setting up ngrok and updating BASE_URL:

1. **Create a test event in Google Calendar:**
   - Title: John Doe
   - Description: 9876543210
   - Time: Tomorrow at 2 PM

2. **Watch your server logs:**
   ```
   📥 Received calendar webhook notification
   Processing calendar event: evt_abc123
   ✅ Created booking: John Doe - 9876543210
   ```

3. **Check your bookings page:**
   - Refresh (or it auto-updates if you have live updates)
   - The booking should be there!

4. **Check ngrok dashboard:**
   - Open: http://127.0.0.1:4040
   - You'll see the webhook request from Google

## When to Use Manual Sync

Even with real-time webhooks working, manual sync is still useful for:

- **Initial setup** - Sync existing calendar events
- **Troubleshooting** - Force a full sync if something seems off
- **Bulk operations** - After making many calendar changes at once
- **Backup** - If webhooks temporarily fail

But for day-to-day use, real-time webhooks handle everything automatically!

## Production Deployment

When you deploy to production:
- Your server will have a real HTTPS URL (e.g., `https://rosae.com`)
- Set `BASE_URL=https://rosae.com` in production .env
- No ngrok needed!
- Webhooks work automatically

## Summary

| Feature | Status | When to Use |
|---------|--------|-------------|
| **Real-Time Webhooks** | ❌ Not working (needs ngrok) | Automatic, instant sync |
| **Manual Sync Button** | ✅ Working | Initial setup, troubleshooting |

**After fix:**

| Feature | Status | When to Use |
|---------|--------|-------------|
| **Real-Time Webhooks** | ✅ Working | Automatic, instant sync (primary) |
| **Manual Sync Button** | ✅ Working | Backup, bulk operations |

## Next Steps

1. **Read:** `QUICK_FIX_WEBHOOKS.md` - 5-minute fix guide
2. **Read:** `START_HERE_NGROK.md` - Detailed ngrok setup
3. **Read:** `CALENDAR_WEBHOOK_DIAGNOSIS.md` - Full technical explanation

## Bottom Line

**YES, bookings SHOULD appear automatically!** Your code is ready, you just need to:
1. Set up ngrok
2. Add BASE_URL to .env
3. Restart server

Then calendar events will sync automatically in real-time. No more clicking "Sync from Calendar" every time! 🎉
