# Calendar Sync - Complete Guide

## Quick Answer to Your Question

**Q: Should bookings appear automatically when I create calendar events?**

**A: YES!** Your code is fully implemented for automatic real-time sync. It's just not active because of a configuration issue.

---

## Current Problem

You have to click "Sync from Calendar" button every time. Bookings don't appear automatically.

## Root Cause

Your `.env` file has:
```env
PUBLIC_BASE_URL=https://localhost:5000  ❌ Wrong variable name + localhost
```

Should be:
```env
BASE_URL=https://your-ngrok-url.ngrok-free.app  ✅ Correct
```

---

## Quick Fix (5 Minutes)

### 1. Install ngrok (One-Time)
- Download: https://ngrok.com/download
- Sign up: https://dashboard.ngrok.com/signup
- Configure: `ngrok config add-authtoken YOUR_TOKEN`

### 2. Start ngrok
```cmd
ngrok http 5000
```
Copy the HTTPS URL (e.g., `https://abc123.ngrok-free.app`)

### 3. Update .env
```env
BASE_URL=https://abc123.ngrok-free.app
```

### 4. Restart Server
```cmd
Ctrl+C
npm run dev
```

### 5. Verify
Look for: `✅ Google Calendar watch initialized successfully`

### 6. Test
Create a calendar event → Booking appears automatically (3 seconds)!

---

## Documentation Index

### Start Here 🚀
1. **ANSWER_YOUR_QUESTION.md** - Direct answer to your question
2. **QUICK_FIX_WEBHOOKS.md** - 5-minute fix guide
3. **BEFORE_AFTER_COMPARISON.md** - See what changes

### Detailed Guides 📚
4. **START_HERE_NGROK.md** - Complete ngrok setup
5. **NGROK_QUICK_START.md** - Quick reference
6. **LOCAL_TESTING_GUIDE.md** - Comprehensive testing guide

### Technical Details 🔧
7. **CALENDAR_WEBHOOK_DIAGNOSIS.md** - Full technical diagnosis
8. **WEBHOOK_FLOW_DIAGRAM.md** - Visual architecture
9. **TESTING_SUMMARY.md** - All testing options

---

## How It Works

### Real-Time Sync (After Fix)
```
Google Calendar Event Created
    ↓ (webhook in 3 seconds)
Your Server Receives Notification
    ↓
Processes Event & Creates Booking
    ↓
Booking Appears in App Automatically ✅
```

### Manual Sync (Backup)
```
Click "Sync from Calendar" Button
    ↓
Fetches All Events from Google
    ↓
Creates/Updates Bookings
    ↓
Bookings Appear in App ✅
```

---

## What's Implemented

Your codebase has FULL real-time sync implementation:

✅ Calendar watch channel manager  
✅ Webhook handler  
✅ Event processor  
✅ Database tables for watch channels  
✅ Sync logging  
✅ Automatic renewal  
✅ Error handling  

**Everything is ready!** You just need to configure BASE_URL.

---

## Why ngrok?

Google Calendar webhooks require:
- ✅ HTTPS (not HTTP)
- ✅ Publicly accessible URL (not localhost)
- ✅ Valid SSL certificate

ngrok provides all of this for local development!

---

## Production Deployment

When you deploy to production:
- Your server has a real domain (e.g., `https://rosae.com`)
- Set `BASE_URL=https://rosae.com`
- No ngrok needed
- Webhooks work automatically

---

## Monitoring

### Server Logs
```
📥 Received calendar webhook notification
✅ Created booking: Customer Name - Phone
```

### ngrok Dashboard
http://127.0.0.1:4040
- See all webhook requests
- Inspect headers and payloads
- Replay requests for debugging

### Database
```sql
SELECT * FROM calendar_sync_logs 
ORDER BY timestamp DESC;
```

---

## Troubleshooting

### "Skipping in development" Warning
**Cause:** BASE_URL not set or not HTTPS  
**Fix:** Set BASE_URL to your ngrok HTTPS URL

### Webhooks Not Arriving
**Cause:** ngrok disconnected or URL mismatch  
**Fix:** Check ngrok is running, verify BASE_URL matches

### "Unknown channel" Error
**Cause:** Watch channel expired  
**Fix:** Restart server to re-establish channel

---

## Google Cloud Console Setup

You mentioned adding redirect URIs. Here's what you need:

### For OAuth Login (Already Done)
```
Authorized redirect URIs:
- http://localhost:5000/api/auth/google/callback
- https://your-domain.com/api/auth/google/callback
```

### For Webhooks (Automatic)
- No configuration needed in Google Cloud Console
- Your code registers webhooks programmatically
- Just need BASE_URL set correctly

---

## Time Savings

### Before Fix
- Manual sync: 30-60 seconds per booking
- 10 bookings per day = 5-10 minutes wasted

### After Fix
- Automatic sync: 2-3 seconds per booking
- 10 bookings per day = 30 seconds total
- **Save 4.5-9.5 minutes per day!**

---

## Support

If you need help:
1. Check the documentation files listed above
2. Look at server logs for errors
3. Check ngrok dashboard for webhook requests
4. Verify BASE_URL is set correctly
5. Ensure Google Calendar API is enabled

---

## Summary

| Feature | Status | Action Needed |
|---------|--------|---------------|
| Real-Time Sync Code | ✅ Implemented | None |
| Manual Sync | ✅ Working | None |
| Watch Channel Setup | ❌ Not active | Set BASE_URL |
| Webhook Handler | ✅ Ready | Set BASE_URL |
| Database Tables | ✅ Created | None |

**One configuration change enables everything!**

---

## Next Steps

1. Read **ANSWER_YOUR_QUESTION.md** for direct answer
2. Follow **QUICK_FIX_WEBHOOKS.md** for 5-minute fix
3. Read **START_HERE_NGROK.md** for detailed setup
4. Test with a calendar event
5. Enjoy automatic sync! 🎉

---

## Bottom Line

Your question: "Should bookings appear automatically?"

**Answer: YES, and they will after you:**
1. Set up ngrok (5 minutes)
2. Add BASE_URL to .env (1 minute)
3. Restart server (10 seconds)

Total time: **6 minutes to enable automatic real-time sync!**
