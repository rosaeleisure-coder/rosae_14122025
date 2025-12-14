# START HERE - Test Calendar Webhooks Locally

## What You're Doing
Setting up ngrok so Google Calendar can send webhooks to your local development server.

## Prerequisites
- Your dev server works (`npm run dev`)
- You have Google Calendar API credentials configured
- You want to test calendar sync locally

## Installation (One-Time Setup)

### 1. Download ngrok
Go to: https://ngrok.com/download
- Click "Download for Windows"
- Extract the ZIP file
- Move `ngrok.exe` to a folder like `C:\ngrok\`

### 2. Create Free Account
Go to: https://dashboard.ngrok.com/signup
- Sign up (it's free!)
- You'll get an auth token

### 3. Configure ngrok
Open Command Prompt and run:
```cmd
cd C:\ngrok
ngrok config add-authtoken YOUR_AUTH_TOKEN_HERE
```
Replace `YOUR_AUTH_TOKEN_HERE` with the token from step 2.

## Daily Usage (Every Time You Develop)

### Terminal 1: Start Your Server
```cmd
npm run dev
```
**Keep this running!**

### Terminal 2: Start ngrok
Open a NEW Command Prompt:
```cmd
cd C:\ngrok
ngrok http 5000
```

You'll see output like this:
```
Forwarding    https://abc123.ngrok-free.app -> http://localhost:5000
```

**Copy that HTTPS URL!** (the one that starts with https://)

### Update Your .env File
Open `.env` and add/update this line:
```env
BASE_URL=https://abc123.ngrok-free.app
```
(Use YOUR actual ngrok URL, not this example)

### Restart Your Server
Go back to Terminal 1:
- Press `Ctrl+C` to stop
- Run `npm run dev` again

## Verify It's Working

### Check 1: Server Logs
You should see:
```
✅ Calendar watch channel established successfully
```

### Check 2: ngrok Dashboard
Open in browser: http://127.0.0.1:4040
You should see the ngrok inspection interface.

### Check 3: Test the Endpoint
Open in browser: `https://your-ngrok-url.ngrok-free.app/api/calendar/webhook`
You should see: "Calendar webhook endpoint is active"

## Test Calendar Sync

### Create a Test Event
1. Go to Google Calendar
2. Create a new event:
   - **Title:** Test Customer
   - **Description:** 9876543210 (a 10-digit phone number)
   - **Date/Time:** Any future time

### Watch the Magic
In Terminal 1 (your server), you should see:
```
📥 Received calendar webhook notification
Processing calendar event...
✅ Created booking: Test Customer - 9876543210
```

Check your app - the booking should appear!

## Important Notes

### ngrok URL Changes
⚠️ **Free ngrok URLs change every time you restart ngrok!**

Every time you restart ngrok:
1. Copy the new HTTPS URL
2. Update `BASE_URL` in `.env`
3. Restart your dev server

### Keep Both Running
You need BOTH terminals running:
- Terminal 1: `npm run dev` (your server)
- Terminal 2: `ngrok http 5000` (the tunnel)

### Don't Close ngrok
If you close ngrok, webhooks stop working. Keep it running while developing.

## Troubleshooting

### "Tunnel not found" Error
**Solution:** You need to sign up and add your auth token:
```cmd
ngrok config add-authtoken YOUR_TOKEN
```

### Webhooks Not Arriving
**Check these:**
1. Is ngrok running? (Terminal 2)
2. Is your server running? (Terminal 1)
3. Does BASE_URL in .env match your ngrok URL?
4. Did you restart the server after updating .env?

**Debug:**
- Open http://127.0.0.1:4040
- Create a calendar event
- Watch for incoming requests in ngrok dashboard

### "Calendar watch requires HTTPS" Warning
This means BASE_URL is not set or doesn't start with `https://`

**Solution:**
1. Make sure ngrok is running
2. Copy the HTTPS URL from ngrok
3. Set it in .env: `BASE_URL=https://your-url.ngrok-free.app`
4. Restart server

## Quick Reference

### Start Everything
```cmd
# Terminal 1
npm run dev

# Terminal 2 (new window)
cd C:\ngrok
ngrok http 5000
```

### Update .env
```env
BASE_URL=https://abc123.ngrok-free.app
```

### Restart Server
```cmd
Ctrl+C
npm run dev
```

## Alternative: Paid ngrok Plan

If you develop frequently, consider ngrok's paid plan ($8/month):
- **Static domain** - URL never changes
- **No need to update .env** every time
- **Higher rate limits**

With paid plan:
1. Reserve a domain (e.g., `myapp.ngrok.io`)
2. Run: `ngrok http 5000 --domain=myapp.ngrok.io`
3. Set `BASE_URL=https://myapp.ngrok.io` once
4. Never update it again!

## Production Deployment

When you deploy to production:
- Your server will have a real HTTPS URL
- Set `BASE_URL` to your production domain
- No need for ngrok in production!

## Need More Help?

- **Quick setup:** See `NGROK_QUICK_START.md`
- **Detailed guide:** See `LOCAL_TESTING_GUIDE.md`
- **How it works:** See `WEBHOOK_FLOW_DIAGRAM.md`

## Summary

1. Install ngrok (one time)
2. Start dev server: `npm run dev`
3. Start ngrok: `ngrok http 5000`
4. Copy HTTPS URL to .env as BASE_URL
5. Restart dev server
6. Test by creating calendar events!

That's it! You're now ready to test calendar webhooks locally. 🎉
