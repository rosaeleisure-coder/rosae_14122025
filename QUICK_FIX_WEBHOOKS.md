# Quick Fix - Enable Real-Time Calendar Webhooks

## The Problem
Manual sync works, but real-time webhooks don't. Bookings don't appear automatically when you create calendar events.

## The Cause
Your `.env` has the wrong variable name and localhost URL:
```env
PUBLIC_BASE_URL=https://localhost:5000  ❌ Wrong!
```

## The Fix (5 Minutes)

### 1. Start ngrok
```cmd
# New terminal
cd C:\ngrok
ngrok http 5000
```

Copy the HTTPS URL (e.g., `https://abc123.ngrok-free.app`)

### 2. Update .env
Add this line with YOUR ngrok URL:
```env
BASE_URL=https://abc123.ngrok-free.app
```

### 3. Restart Server
```cmd
Ctrl+C
npm run dev
```

### 4. Verify Success
Look for this in server logs:
```
✅ Google Calendar watch initialized successfully
```

## Test It

1. Create a Google Calendar event:
   - Title: Test Customer
   - Description: 9876543210
   - Time: Any future time

2. Watch server logs for:
   ```
   📥 Received calendar webhook notification
   ✅ Created booking: Test Customer
   ```

3. Check your bookings page - it should appear automatically!

## Done! 🎉

Your calendar events will now sync automatically in real-time.

## Troubleshooting

**Still seeing "Skipping in development"?**
- Check BASE_URL is set (not PUBLIC_BASE_URL)
- Verify it starts with https://
- Restart server after changing .env

**Webhooks not arriving?**
- Check ngrok is running
- Visit http://127.0.0.1:4040 to see incoming requests
- Verify BASE_URL matches your current ngrok URL

## Full Guide
See `CALENDAR_WEBHOOK_DIAGNOSIS.md` for detailed explanation.
