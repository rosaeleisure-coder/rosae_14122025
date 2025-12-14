# Testing Calendar Webhooks Locally - Complete Summary

## The Challenge
Google Calendar webhooks require HTTPS URLs. Your local `http://localhost:5000` won't work.

## The Solution
Use **ngrok** to create a secure HTTPS tunnel to your local server.

## What You Need
1. ngrok (free) - Download from https://ngrok.com/download
2. Free ngrok account - Sign up at https://dashboard.ngrok.com/signup
3. 5 minutes of setup time

## Quick Start Commands

### One-Time Setup
```cmd
# 1. Download ngrok from https://ngrok.com/download
# 2. Extract to C:\ngrok\
# 3. Get auth token from https://dashboard.ngrok.com/get-started/your-authtoken
# 4. Configure:
cd C:\ngrok
ngrok config add-authtoken YOUR_AUTH_TOKEN
```

### Every Development Session
```cmd
# Terminal 1: Start your server
npm run dev

# Terminal 2: Start ngrok
cd C:\ngrok
ngrok http 5000

# Copy the HTTPS URL (e.g., https://abc123.ngrok-free.app)
# Add to .env:
BASE_URL=https://abc123.ngrok-free.app

# Restart server (Terminal 1)
Ctrl+C
npm run dev
```

## How It Works

```
Google Calendar
    ↓ (sends webhook via HTTPS)
ngrok Public URL (https://abc123.ngrok-free.app)
    ↓ (secure tunnel)
Your Local Server (http://localhost:5000)
    ↓ (processes event)
Your Database (creates booking)
    ↓ (optional)
WhatsApp API (sends confirmation)
```

## Testing Steps

1. **Start both terminals** (server + ngrok)
2. **Update .env** with ngrok URL
3. **Restart server**
4. **Create calendar event** with:
   - Title: Customer name
   - Description: Phone number (10 digits)
   - Time: Any future slot
5. **Watch server logs** for webhook processing
6. **Check your app** for the new booking

## Monitoring Tools

### 1. ngrok Dashboard
Open: http://127.0.0.1:4040
- See all incoming webhook requests
- Inspect request/response details
- Replay requests for debugging

### 2. Server Logs (Terminal 1)
Watch for:
```
📥 Received calendar webhook notification
✅ Created booking: Customer Name - 1234567890
```

### 3. Your Application
- Check bookings list
- Verify customer details
- Confirm WhatsApp messages sent

## Important Notes

### Free ngrok Limitations
- ⚠️ URL changes every time you restart ngrok
- ⚠️ Must update BASE_URL in .env each time
- ⚠️ Rate limits apply (usually sufficient for development)

### Paid ngrok Benefits ($8/month)
- ✅ Static domain (never changes)
- ✅ Set BASE_URL once, forget about it
- ✅ Higher rate limits
- ✅ Better for daily development

## Common Issues

### Issue: "Calendar watch requires HTTPS"
**Cause:** BASE_URL not set or not HTTPS
**Fix:** 
1. Ensure ngrok is running
2. Copy HTTPS URL to .env
3. Restart server

### Issue: Webhooks not arriving
**Cause:** ngrok disconnected or URL mismatch
**Fix:**
1. Check ngrok is running (Terminal 2)
2. Verify BASE_URL matches current ngrok URL
3. Check http://127.0.0.1:4040 for requests

### Issue: "Tunnel not found"
**Cause:** Auth token not configured
**Fix:** Run `ngrok config add-authtoken YOUR_TOKEN`

## Files Created for You

1. **START_HERE_NGROK.md** - Begin here! Step-by-step setup
2. **NGROK_QUICK_START.md** - 5-minute quick reference
3. **LOCAL_TESTING_GUIDE.md** - Comprehensive guide with troubleshooting
4. **WEBHOOK_FLOW_DIAGRAM.md** - Visual explanation of how it works
5. **TESTING_SUMMARY.md** - This file (overview)

## Recommended Reading Order

1. **START_HERE_NGROK.md** - Do this first!
2. **NGROK_QUICK_START.md** - Quick reference for daily use
3. **WEBHOOK_FLOW_DIAGRAM.md** - Understand the architecture
4. **LOCAL_TESTING_GUIDE.md** - Deep dive when needed

## Production Deployment

When you deploy to production:
- Your server will have a real domain with HTTPS
- Set `BASE_URL=https://yourdomain.com`
- No ngrok needed!
- Webhooks work automatically

## Alternative Testing Methods

### Without Real Calendar Events
You can also test by:
1. Using the admin panel "Manual Sync" button
2. Calling the sync API endpoint directly
3. Using test webhook endpoints (if implemented)

### With Postman/curl
You can simulate webhooks:
```cmd
curl -X POST http://localhost:5000/api/calendar/webhook \
  -H "X-Goog-Channel-ID: test-channel" \
  -H "X-Goog-Resource-State: exists"
```

## Next Steps

1. **Read START_HERE_NGROK.md** for detailed setup
2. **Install and configure ngrok**
3. **Test with a calendar event**
4. **Monitor the ngrok dashboard**
5. **Celebrate when it works!** 🎉

## Support

If you get stuck:
1. Check the troubleshooting sections in the guides
2. Look at ngrok dashboard (http://127.0.0.1:4040)
3. Review server logs for errors
4. Verify all environment variables are set
5. Ensure Google Calendar API is enabled

## Summary Checklist

Before testing:
- [ ] ngrok installed and configured
- [ ] Dev server running (Terminal 1)
- [ ] ngrok running (Terminal 2)
- [ ] BASE_URL in .env matches ngrok URL
- [ ] Server restarted after updating .env
- [ ] Startup logs show "Calendar watch channel established"

Ready to test:
- [ ] Create calendar event with name and phone
- [ ] Watch server logs for webhook
- [ ] Check booking appears in app
- [ ] Verify WhatsApp message sent (if configured)

## You're All Set!

You now have everything you need to test calendar webhooks locally. Start with **START_HERE_NGROK.md** and you'll be up and running in 5 minutes!
