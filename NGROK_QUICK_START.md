# ngrok Quick Start - 5 Minute Setup

## What You Need
- ngrok (free account)
- 2 terminal windows
- 5 minutes

## Step-by-Step

### 1. Install ngrok
Download from: https://ngrok.com/download
Extract to a folder and add to PATH (or run from that folder)

### 2. Sign Up & Get Token
1. Sign up: https://dashboard.ngrok.com/signup
2. Get token: https://dashboard.ngrok.com/get-started/your-authtoken
3. Run: `ngrok config add-authtoken YOUR_TOKEN`

### 3. Start Your Server
**Terminal 1:**
```cmd
npm run dev
```
Leave this running!

### 4. Start ngrok
**Terminal 2:**
```cmd
ngrok http 5000
```

You'll see something like:
```
Forwarding    https://abc123.ngrok-free.app -> http://localhost:5000
```

### 5. Update .env
Copy the HTTPS URL and add to `.env`:
```env
BASE_URL=https://abc123.ngrok-free.app
```

### 6. Restart Server
**Terminal 1:**
```cmd
Ctrl+C
npm run dev
```

## Done! 🎉

Your local server is now accessible via HTTPS and can receive Google Calendar webhooks.

## Test It

1. **Check startup logs** - Should see "Calendar watch channel established"
2. **Visit ngrok dashboard** - http://127.0.0.1:4040
3. **Create a calendar event** - Watch it sync to your app!

## Daily Workflow

Every time you start development:
1. Start dev server: `npm run dev`
2. Start ngrok: `ngrok http 5000`
3. Copy new ngrok URL to `.env` BASE_URL
4. Restart dev server

## Pro Tip

Keep both terminals visible side-by-side:
- Left: Dev server logs
- Right: ngrok running

## Troubleshooting

**ngrok URL changes?**
- Free tier gives you a new URL each time
- Update BASE_URL in .env and restart server

**Webhooks not working?**
- Check ngrok is running
- Verify BASE_URL matches ngrok URL
- Look at http://127.0.0.1:4040 for incoming requests

**Need static URL?**
- Upgrade to ngrok paid plan
- Get a reserved domain
- Never update BASE_URL again!

## Full Guide
See `LOCAL_TESTING_GUIDE.md` for detailed instructions and troubleshooting.
