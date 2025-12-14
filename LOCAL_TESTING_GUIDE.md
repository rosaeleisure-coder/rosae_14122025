# Local Testing Guide - Calendar Webhooks with ngrok

## Why You Need This
Google Calendar webhooks require HTTPS URLs. Your local `http://localhost:5000` won't work. You need to expose your local server to the internet using **ngrok**.

## Quick Setup (5 Minutes)

### Step 1: Install ngrok

#### Option A: Download from Website (Recommended for Windows)
1. Go to https://ngrok.com/download
2. Download the Windows version
3. Extract `ngrok.exe` to a folder (e.g., `C:\ngrok\`)
4. Add to PATH or run from that folder

#### Option B: Using Chocolatey (if you have it)
```cmd
choco install ngrok
```

#### Option C: Using Scoop (if you have it)
```cmd
scoop install ngrok
```

### Step 2: Sign Up for ngrok (Free)
1. Go to https://dashboard.ngrok.com/signup
2. Create a free account
3. Copy your authtoken from https://dashboard.ngrok.com/get-started/your-authtoken

### Step 3: Configure ngrok
```cmd
ngrok config add-authtoken YOUR_AUTH_TOKEN_HERE
```

### Step 4: Start Your Development Server
```cmd
npm run dev
```
Keep this terminal running.

### Step 5: Start ngrok (New Terminal)
Open a **new terminal** and run:
```cmd
ngrok http 5000
```

You'll see output like:
```
Session Status                online
Account                       your-email@example.com
Version                       3.x.x
Region                        United States (us)
Latency                       -
Web Interface                 http://127.0.0.1:4040
Forwarding                    https://abc123.ngrok-free.app -> http://localhost:5000
```

### Step 6: Update Your .env File
Copy the HTTPS URL from ngrok (e.g., `https://abc123.ngrok-free.app`) and add to your `.env`:

```env
# Add this line (replace with your actual ngrok URL)
BASE_URL=https://abc123.ngrok-free.app
```

**Important:** Don't include a trailing slash!

### Step 7: Restart Your Development Server
1. Stop the server (Ctrl+C)
2. Start it again:
```cmd
npm run dev
```

## Verify It's Working

### 1. Check the Startup Logs
You should see:
```
Setting up Google Calendar watch channel...
✅ Calendar watch channel established successfully
```

### 2. Test the Webhook Endpoint
Open in browser: `https://your-ngrok-url.ngrok-free.app/api/calendar/webhook`

You should see: `Calendar webhook endpoint is active`

### 3. Check ngrok Dashboard
Open http://127.0.0.1:4040 in your browser to see incoming webhook requests in real-time.

## Testing the Calendar Sync

### Test 1: Create a Calendar Event
1. Go to Google Calendar
2. Create a new event with:
   - Title: Customer name
   - Description: Phone number (10 digits)
   - Time: Any future time slot

### Test 2: Watch the Logs
In your development server terminal, you should see:
```
📥 Received calendar webhook notification
Processing calendar event: [Event ID]
✅ Created/updated booking from calendar event
```

### Test 3: Check Your Database
The booking should appear in your application's bookings list.

## Common Issues & Solutions

### Issue 1: "Tunnel not found" or ngrok not working
**Solution:** Make sure you:
1. Signed up for ngrok account
2. Ran `ngrok config add-authtoken YOUR_TOKEN`
3. Are running `ngrok http 5000` (not 3000 or other port)

### Issue 2: Webhooks not arriving
**Solution:** 
1. Check ngrok is still running (it can disconnect)
2. Verify BASE_URL in .env matches your current ngrok URL
3. Restart your dev server after changing BASE_URL
4. Check ngrok dashboard (http://127.0.0.1:4040) for incoming requests

### Issue 3: ngrok URL changes every time
**Solution:** 
- Free ngrok URLs change on restart
- Either: Keep ngrok running continuously
- Or: Get a paid ngrok plan for a static domain
- Or: Update BASE_URL each time ngrok restarts

### Issue 4: "ERR_NGROK_6024" or rate limit errors
**Solution:** 
- Free ngrok has rate limits
- Sign up for a free account to increase limits
- For heavy testing, consider ngrok paid plan

## Development Workflow

### Daily Workflow
1. Start dev server: `npm run dev`
2. Start ngrok: `ngrok http 5000` (in new terminal)
3. Copy ngrok URL to `.env` as `BASE_URL`
4. Restart dev server
5. Start testing!

### Keep Both Running
- Terminal 1: Your dev server (`npm run dev`)
- Terminal 2: ngrok (`ngrok http 5000`)
- Browser: ngrok dashboard (http://127.0.0.1:4040)

## Alternative: Use a Paid ngrok Plan

### Benefits
- Static domain (no need to update BASE_URL)
- Higher rate limits
- Better for continuous development

### Setup
1. Upgrade at https://dashboard.ngrok.com/billing
2. Reserve a domain (e.g., `myapp.ngrok.io`)
3. Run: `ngrok http 5000 --domain=myapp.ngrok.io`
4. Set `BASE_URL=https://myapp.ngrok.io` once in `.env`

## Testing Without Real Calendar Events

You can also test by manually triggering the sync:

### Option 1: Use the Admin UI
1. Go to your app's admin panel
2. Navigate to Calendar Sync settings
3. Click "Sync Now" or "Manual Sync"

### Option 2: Use the API Endpoint
```cmd
curl -X POST http://localhost:5000/api/admin/calendar/sync
```

### Option 3: Use the Test Endpoint (if available)
```cmd
curl -X POST http://localhost:5000/api/admin/calendar/test-webhook
```

## Production Deployment

When you deploy to production:
1. Your production server will have a real HTTPS URL
2. Set `BASE_URL` to your production URL (e.g., `https://yourdomain.com`)
3. No need for ngrok in production!

## Quick Reference

### Start Everything
```cmd
# Terminal 1
npm run dev

# Terminal 2
ngrok http 5000
```

### Update .env
```env
BASE_URL=https://your-ngrok-url.ngrok-free.app
```

### Restart Server
```cmd
Ctrl+C
npm run dev
```

### Check Logs
- Dev server: Terminal 1
- Webhook requests: http://127.0.0.1:4040
- Application logs: Browser console

## Need Help?

If you're still having issues:
1. Check both terminals are running
2. Verify ngrok URL matches BASE_URL in .env
3. Look at ngrok dashboard for incoming requests
4. Check dev server logs for errors
5. Ensure Google Calendar API is enabled
6. Verify OAuth credentials are correct
