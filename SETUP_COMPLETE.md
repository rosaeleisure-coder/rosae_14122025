# ✅ Setup Complete - Calendar Webhook Configuration

## What I Did

Updated your `.env` file with the correct BASE_URL for calendar webhooks:

```env
BASE_URL=https://unheaded-unconfusably-jammie.ngrok-free.dev
```

## Next Steps

### 1. Restart Your Development Server

Stop your current server (if running) and restart:

```cmd
Ctrl+C
npm run dev
```

### 2. Verify Watch Channel is Established

Look for these lines in your server startup logs:

```
Setting up Google Calendar watch channel...
Setting up watch channel with webhook URL: https://unheaded-unconfusably-jammie.ngrok-free.dev/api/calendar/webhook
Watch channel established successfully: {
  channelId: 'rosae-calendar-watch-...',
  resourceId: '...',
  expiration: '...'
}
✅ Google Calendar watch initialized successfully
```

### 3. Test Real-Time Sync

#### Create a Test Calendar Event

1. Go to Google Calendar
2. Create a new event:
   - **Title:** Test Customer
   - **Description:** 9876543210 (10-digit phone number)
   - **Date:** Tomorrow
   - **Time:** 2:00 PM - 3:00 PM

#### Watch Your Server Logs

You should see:
```
📥 Received calendar webhook notification
Processing calendar event: evt_abc123
✅ Created booking: Test Customer - 9876543210
```

#### Check Your Bookings Page

- Open your app
- Go to bookings page
- The booking should appear automatically!

### 4. Monitor Webhooks (Optional)

Open ngrok dashboard to see webhook requests in real-time:
```
http://127.0.0.1:4040
```

You'll see:
- POST requests to `/api/calendar/webhook`
- Request headers from Google
- Response status (should be 200 OK)

## Troubleshooting

### If You See "Skipping in development" Warning

**Problem:** BASE_URL not being read correctly

**Solutions:**
1. Make sure you saved the `.env` file
2. Restart your server completely
3. Check there are no typos in BASE_URL
4. Verify ngrok is still running

### If Webhooks Don't Arrive

**Check:**
1. ✅ ngrok is running (`ngrok http 5000`)
2. ✅ Server is running (`npm run dev`)
3. ✅ BASE_URL matches your ngrok URL exactly
4. ✅ Server logs show "Calendar watch initialized successfully"

**Debug:**
- Open http://127.0.0.1:4040
- Create a calendar event
- Watch for incoming POST requests
- If no requests appear, check BASE_URL

### If ngrok URL Changes

Free ngrok URLs change when you restart ngrok. If that happens:

1. Copy the new ngrok URL
2. Update BASE_URL in `.env`
3. Restart your server

**Pro Tip:** Keep ngrok running continuously to avoid URL changes!

## What Happens Now

### Before (Manual Sync)
```
Create calendar event → Nothing happens → Click "Sync from Calendar" → Booking appears
```

### After (Automatic Sync)
```
Create calendar event → Webhook arrives (3 seconds) → Booking appears automatically ✅
```

## Important Notes

### Keep Both Running

You need TWO terminals:
- **Terminal 1:** `npm run dev` (your server)
- **Terminal 2:** `ngrok http 5000` (the tunnel)

### ngrok URL Validity

Your current ngrok URL is:
```
https://unheaded-unconfusably-jammie.ngrok-free.dev
```

This URL is valid as long as:
- ✅ ngrok is running
- ✅ You don't restart ngrok
- ✅ You don't close the ngrok terminal

### When ngrok Restarts

If you restart ngrok, you'll get a NEW URL. Then you need to:
1. Copy the new URL
2. Update BASE_URL in `.env`
3. Restart your server

## Testing Checklist

After restarting your server, verify:

- [ ] Server starts without errors
- [ ] Logs show "Calendar watch initialized successfully"
- [ ] No "Skipping in development" warning
- [ ] ngrok is running in separate terminal
- [ ] ngrok dashboard accessible at http://127.0.0.1:4040

Then test:

- [ ] Create a calendar event with name and phone
- [ ] Server logs show "Received calendar webhook notification"
- [ ] Server logs show "Created booking: [Name]"
- [ ] Booking appears in your app automatically
- [ ] ngrok dashboard shows POST request to /api/calendar/webhook

## Success Indicators

### ✅ Everything Working

**Server Logs:**
```
✅ Google Calendar watch initialized successfully
📥 Received calendar webhook notification
✅ Created booking: Test Customer - 9876543210
```

**ngrok Dashboard:**
```
POST /api/calendar/webhook - 200 OK
```

**Your App:**
```
Booking appears automatically within 3 seconds
```

### ❌ Not Working Yet

**Server Logs:**
```
⚠️  Calendar watch requires HTTPS webhook URL. Skipping in development.
```

**Solution:** Restart server after updating .env

## Production Deployment

When you deploy to production:

1. Your server will have a real domain (e.g., `https://rosae.com`)
2. Update `.env` in production:
   ```env
   BASE_URL=https://rosae.com
   ```
3. No ngrok needed!
4. Webhooks work automatically

## Summary

✅ `.env` updated with BASE_URL  
✅ ngrok URL configured  
✅ Ready to test real-time sync  

**Next:** Restart your server and create a test calendar event!

## Need Help?

If something doesn't work:
1. Check both terminals are running
2. Verify BASE_URL in .env matches ngrok URL
3. Look at server logs for errors
4. Check ngrok dashboard for incoming requests
5. Review `CALENDAR_WEBHOOK_DIAGNOSIS.md` for detailed troubleshooting

---

**You're all set! Restart your server and enjoy automatic calendar sync! 🎉**
