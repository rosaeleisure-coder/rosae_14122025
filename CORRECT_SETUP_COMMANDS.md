# ✅ Correct Setup Commands

## The Problem

Your ngrok is pointing to port 80, but your server runs on port 5000!

```
❌ WRONG:  ngrok http 80  → localhost:80 (nothing here)
✅ CORRECT: ngrok http 5000 → localhost:5000 (your server!)
```

## Fix It Now (2 Steps)

### Terminal 2 (ngrok)

Stop and restart with correct port:

```cmd
Ctrl+C
ngrok http 5000
```

**Copy the new HTTPS URL** (it might be the same or different)

### Terminal 1 (server)

If the ngrok URL changed, update `.env` first:

```env
BASE_URL=https://your-new-ngrok-url.ngrok-free.dev
```

Then restart:

```cmd
Ctrl+C
npm run dev
```

## What You Should See

### Terminal 2 (ngrok) ✅
```
ngrok

Session Status                online
Account                       rosaeleisure@gmail.com (Plan: Free)
Version                       3.24.0-msix
Region                        India (in)
Web Interface                 http://127.0.0.1:4040
Forwarding                    https://unheaded-unconfusably-jammie.ngrok-free.dev -> http://localhost:5000 ✅

Connections                   ttl     opn     rt1     rt5     p50     p90
                              0       0       0.00    0.00    0.00    0.00
```

**Key line:** `-> http://localhost:5000` ✅

### Terminal 1 (server) ✅
```
Using PostgreSQL database: postgresql://postgres:***@localhost:5432/rosae_db
[startup] Ensured payslips dir: ...
Initializing Google tokens from environment variables
Setting up Google Calendar watch channel...
Setting up watch channel with webhook URL: https://unheaded-unconfusably-jammie.ngrok-free.dev/api/calendar/webhook
Watch channel established successfully: {
  channelId: 'rosae-calendar-watch-1731600000-abc123',
  resourceId: 'xyz789',
  expiration: '1731686400000'
}
✅ Google Calendar watch initialized successfully
✅ CDL routes registered
8:34:43 PM [express] serving on port 5000
```

**Key line:** `✅ Google Calendar watch initialized successfully`

## Test It

### 1. Test Webhook Endpoint

Open in browser:
```
https://unheaded-unconfusably-jammie.ngrok-free.dev/api/calendar/webhook
```

You should see:
```
Calendar webhook endpoint is active
```

### 2. Create Calendar Event

1. Go to Google Calendar
2. Create event:
   - Title: Test Customer
   - Description: 9876543210
   - Time: Tomorrow 2 PM

### 3. Watch Server Logs

You should see:
```
📥 Received calendar webhook notification
Processing calendar event: evt_abc123
✅ Created booking: Test Customer - 9876543210
```

### 4. Check ngrok Dashboard

Open: http://127.0.0.1:4040

You should see:
```
POST /api/calendar/webhook - 200 OK
```

## Quick Reference

### Correct Commands
```cmd
# Terminal 2
ngrok http 5000

# Terminal 1
npm run dev
```

### Ports to Remember
- Your server: `localhost:5000` ✅
- ngrok should forward to: `5000` ✅
- NOT: `80` ❌

## Common Mistakes

| Wrong ❌ | Correct ✅ |
|----------|------------|
| `ngrok http 80` | `ngrok http 5000` |
| `ngrok http 3000` | `ngrok http 5000` |
| `ngrok http 8080` | `ngrok http 5000` |

**Always use port 5000!**

## Troubleshooting

### "Connection refused" in ngrok dashboard
**Cause:** ngrok pointing to wrong port  
**Fix:** Use `ngrok http 5000`

### "Calendar watch requires HTTPS" warning
**Cause:** BASE_URL not set or server not restarted  
**Fix:** Update .env and restart server

### Webhooks not arriving
**Cause:** ngrok pointing to wrong port  
**Fix:** Use `ngrok http 5000`

## Summary

1. ✅ Stop ngrok: `Ctrl+C`
2. ✅ Start with correct port: `ngrok http 5000`
3. ✅ Update BASE_URL in .env (if URL changed)
4. ✅ Restart server: `Ctrl+C` then `npm run dev`
5. ✅ Verify: Look for "Calendar watch initialized successfully"
6. ✅ Test: Create calendar event

**Do this now and your webhooks will work!** 🚀
