# Calendar Webhook Flow - How It Works

## The Problem
```
Google Calendar ❌ http://localhost:5000
(Requires HTTPS)    (Not accessible from internet)
```

## The Solution with ngrok
```
Google Calendar ✅ https://abc123.ngrok-free.app ➜ ngrok ➜ http://localhost:5000
(Happy!)           (Public HTTPS URL)              (Tunnel) (Your local server)
```

## Complete Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        YOUR COMPUTER                             │
│                                                                  │
│  ┌──────────────────┐         ┌──────────────────┐             │
│  │  Terminal 1      │         │  Terminal 2      │             │
│  │                  │         │                  │             │
│  │  npm run dev     │         │  ngrok http 5000 │             │
│  │  (Port 5000)     │         │                  │             │
│  └────────┬─────────┘         └────────┬─────────┘             │
│           │                            │                        │
│           │                            │                        │
│  ┌────────▼─────────────────────────────▼─────────┐            │
│  │                                                 │            │
│  │         Your Express Server                    │            │
│  │         http://localhost:5000                  │            │
│  │                                                 │            │
│  │  Routes:                                       │            │
│  │  • /api/calendar/webhook ← Receives webhooks  │            │
│  │  • /api/bookings ← Your app                   │            │
│  │  • /api/admin/* ← Admin panel                 │            │
│  │                                                 │            │
│  └─────────────────────────────────────────────────┘            │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
                              ▲
                              │
                              │ HTTPS Tunnel
                              │
                    ┌─────────┴──────────┐
                    │                    │
                    │  ngrok Cloud       │
                    │  Service           │
                    │                    │
                    └─────────┬──────────┘
                              │
                              │ Public HTTPS URL
                              │ https://abc123.ngrok-free.app
                              │
                    ┌─────────▼──────────┐
                    │                    │
                    │  Google Calendar   │
                    │  API               │
                    │                    │
                    │  Sends webhooks    │
                    │  when events       │
                    │  change            │
                    │                    │
                    └────────────────────┘
```

## Step-by-Step Flow

### 1. Setup Phase
```
You ➜ Start dev server (npm run dev)
You ➜ Start ngrok (ngrok http 5000)
You ➜ Copy ngrok URL to .env
You ➜ Restart dev server
Server ➜ Registers webhook with Google Calendar
Google ➜ Confirms webhook registration
```

### 2. When Calendar Event Changes
```
User ➜ Creates/updates event in Google Calendar
Google Calendar ➜ Detects change
Google Calendar ➜ Sends webhook to https://abc123.ngrok-free.app/api/calendar/webhook
ngrok ➜ Receives webhook
ngrok ➜ Forwards to http://localhost:5000/api/calendar/webhook
Your Server ➜ Processes webhook
Your Server ➜ Fetches event details from Google
Your Server ➜ Creates/updates booking in database
Your Server ➜ Sends WhatsApp message (if configured)
```

## What Each Component Does

### Your Express Server (localhost:5000)
- Runs your application
- Handles webhook requests
- Processes calendar events
- Manages database
- Sends WhatsApp messages

### ngrok
- Creates a secure tunnel
- Provides public HTTPS URL
- Forwards requests to your local server
- Shows request logs at http://127.0.0.1:4040

### Google Calendar API
- Monitors your calendar for changes
- Sends webhook notifications
- Provides event details
- Requires HTTPS webhook URL

## Request Flow Example

### Creating a Calendar Event
```
1. You create event in Google Calendar
   └─ Title: "John Doe"
   └─ Description: "9876543210"
   └─ Time: "2024-11-15 14:00"

2. Google Calendar sends webhook:
   POST https://abc123.ngrok-free.app/api/calendar/webhook
   Headers: {
     "X-Goog-Channel-ID": "channel-123",
     "X-Goog-Resource-State": "exists"
   }

3. ngrok forwards to:
   POST http://localhost:5000/api/calendar/webhook

4. Your server processes:
   ├─ Validates webhook
   ├─ Fetches event details from Google
   ├─ Extracts: name="John Doe", phone="9876543210"
   ├─ Creates booking in database
   └─ Sends WhatsApp confirmation

5. Response flows back:
   Your Server ➜ ngrok ➜ Google Calendar
   Status: 200 OK
```

## Monitoring Tools

### 1. ngrok Dashboard (http://127.0.0.1:4040)
```
┌─────────────────────────────────────────┐
│ ngrok Web Interface                     │
├─────────────────────────────────────────┤
│ Requests:                               │
│                                         │
│ POST /api/calendar/webhook              │
│ Status: 200 OK                          │
│ Time: 45ms                              │
│                                         │
│ [View Details] [Replay]                 │
└─────────────────────────────────────────┘
```

### 2. Your Server Logs (Terminal 1)
```
📥 Received calendar webhook notification
Processing calendar event: evt_abc123
✅ Created booking: John Doe - 9876543210
📱 Sent WhatsApp confirmation
```

### 3. Google Calendar API Console
- View webhook registrations
- Check quota usage
- Monitor API calls

## Security Notes

### What ngrok Does
✅ Creates encrypted tunnel
✅ Provides HTTPS
✅ Forwards requests securely
✅ Shows request logs

### What ngrok Does NOT Do
❌ Store your data
❌ Modify requests
❌ Access your database
❌ See your environment variables

## Production vs Development

### Development (with ngrok)
```
Google ➜ ngrok URL ➜ ngrok tunnel ➜ localhost:5000
```

### Production (no ngrok needed)
```
Google ➜ your-domain.com (HTTPS) ➜ Your server
```

## Common Scenarios

### Scenario 1: Testing Locally
```
Developer ➜ Starts ngrok
Developer ➜ Updates .env with ngrok URL
Developer ➜ Restarts server
Developer ➜ Creates test calendar event
Google ➜ Sends webhook to ngrok URL
ngrok ➜ Forwards to localhost
Server ➜ Processes and creates booking
Developer ➜ Sees booking in app ✅
```

### Scenario 2: ngrok Restarts
```
ngrok ➜ Disconnects (new URL assigned)
Developer ➜ Restarts ngrok
Developer ➜ Gets new URL: https://xyz789.ngrok-free.app
Developer ➜ Updates BASE_URL in .env
Developer ➜ Restarts server
Server ➜ Re-registers webhook with new URL
Google ➜ Now sends webhooks to new URL ✅
```

### Scenario 3: Debugging
```
Event not syncing? Check:
1. Is ngrok running? ➜ Check Terminal 2
2. Is server running? ➜ Check Terminal 1
3. Does BASE_URL match ngrok? ➜ Check .env
4. Are webhooks arriving? ➜ Check http://127.0.0.1:4040
5. Any errors? ➜ Check server logs
```

## Quick Checklist

Before testing webhooks:
- [ ] Dev server running (Terminal 1)
- [ ] ngrok running (Terminal 2)
- [ ] BASE_URL in .env matches ngrok URL
- [ ] Server restarted after updating BASE_URL
- [ ] Startup logs show "Calendar watch channel established"
- [ ] ngrok dashboard accessible at http://127.0.0.1:4040

## Next Steps

1. Follow `NGROK_QUICK_START.md` for setup
2. Read `LOCAL_TESTING_GUIDE.md` for detailed instructions
3. Create a test calendar event
4. Watch the magic happen! ✨
