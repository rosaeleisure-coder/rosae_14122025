# ⚠️ URGENT: Fix ngrok Port

## Problem Detected!

Your ngrok is forwarding to the **WRONG PORT**:

```
Forwarding: https://unheaded-unconfusably-jammie.ngrok-free.dev -> http://localhost:80 ❌
```

But your server runs on port **5000**, not port 80!

## Fix It Now

### Step 1: Stop ngrok

In your ngrok terminal (Terminal 2):
```cmd
Ctrl+C
```

### Step 2: Start ngrok with Correct Port

```cmd
ngrok http 5000
```

**Important:** Use `5000` not `80`!

### Step 3: Verify Correct Port

You should now see:
```
Forwarding: https://[something].ngrok-free.dev -> http://localhost:5000 ✅
```

### Step 4: Update BASE_URL (if URL changed)

If ngrok gave you a NEW URL, update your `.env`:

```env
BASE_URL=https://your-new-ngrok-url.ngrok-free.dev
```

Then restart your server:
```cmd
Ctrl+C
npm run dev
```

### Step 5: If URL is Still the Same

If ngrok gave you the same URL (`https://unheaded-unconfusably-jammie.ngrok-free.dev`), you're good! Just restart your server:

```cmd
Ctrl+C
npm run dev
```

## Why This Matters

```
Before (Wrong):
Google Calendar → ngrok → localhost:80 ❌ (nothing listening here)

After (Correct):
Google Calendar → ngrok → localhost:5000 ✅ (your server is here!)
```

## Quick Commands

```cmd
# Terminal 2 (ngrok)
Ctrl+C
ngrok http 5000

# Terminal 1 (server)
Ctrl+C
npm run dev
```

## Verification

After fixing:

1. **ngrok should show:**
   ```
   Forwarding: https://[url].ngrok-free.dev -> http://localhost:5000 ✅
   ```

2. **Server logs should show:**
   ```
   ✅ Google Calendar watch initialized successfully
   ```

3. **Test the webhook endpoint:**
   Open in browser: `https://your-ngrok-url.ngrok-free.dev/api/calendar/webhook`
   
   You should see: "Calendar webhook endpoint is active"

## Summary

- ❌ `ngrok http 80` - Wrong!
- ✅ `ngrok http 5000` - Correct!

**Fix it now and restart your server!**
