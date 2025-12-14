# Quick Start Guide
## Get Your Real-Time Calendar Sync Running in 5 Minutes

---

## 🚀 Quick Setup (5 Steps)

### 1️⃣ Fix HTTPS (Use ngrok for local dev)

```bash
# Install ngrok
npm install -g ngrok

# Start your server
npm start

# In new terminal, start ngrok
ngrok http 5000

# Copy the HTTPS URL (e.g., https://abc123.ngrok.io)
```

### 2️⃣ Update .env File

Add these lines to your `.env`:

```bash
# Update these with your ngrok URL
BASE_URL=https://abc123.ngrok.io
PUBLIC_BASE_URL=https://abc123.ngrok.io
GOOGLE_REDIRECT_URI=https://abc123.ngrok.io/api/webhooks/booking

# Add TurboDev configuration
TURBODEV_API_URL=https://api.turbodev.ai/api/organizations/68c25929450ec2ea1f50af71/integrations/genericWebhook/69173c6e0733b0252f07b7fa/webhook
TURBODEV_API_TOKEN=none
WHATSAPP_ENABLED=true

# Add Calendar Watch
CALENDAR_WATCH_ENABLED=true
CALENDAR_SYNC_WINDOW_DAYS=30
```

### 3️⃣ Run Database Migration

```bash
psql postgresql://postgres:admin@localhost:5432/rosae_db < server/migrations/001_add_calendar_watch_tables.sql
```

### 4️⃣ Restart Server

```bash
# Stop server (Ctrl+C)
npm start

# Look for: "✅ Google Calendar watch initialized successfully"
```

### 5️⃣ Test It!

**Create a test event in Google Calendar**:
- **Title**: `Screen-1 - 2 guests`
- **Description**: `Booking: Test User\nPaid: 500\n9876543210`
- **Time**: Any future time

**Wait 1-3 seconds** → Booking appears in dashboard + WhatsApp sent! 🎉

---

## ✅ Verify It's Working

```bash
# Check watch status
curl http://localhost:5000/api/admin/calendar/watch/status

# Test WhatsApp
curl -X POST http://localhost:5000/api/test/whatsapp/send \
  -H "Content-Type: application/json" \
  -d "{\"phoneNumber\": \"9876543210\"}"

# View sync logs
curl http://localhost:5000/api/admin/calendar/sync/logs
```

---

## 🚨 Common Issues

| Issue | Fix |
|-------|-----|
| "Calendar watch requires HTTPS" | Use ngrok HTTPS URL in BASE_URL |
| "No Google tokens found" | Tokens should auto-load from .env |
| "TurboDev API not configured" | Add TURBODEV_API_URL to .env |
| Watch not initializing | Restart server after .env changes |

---

## 📚 Detailed Guides

- **SETUP_INSTRUCTIONS.md** - Step-by-step setup
- **CONFIGURATION_GUIDE.md** - All configuration details
- **DEPLOYMENT_CHECKLIST.md** - Production deployment
- **IMPLEMENTATION_SUMMARY.md** - Technical overview

---

## 🎯 What You Get

✅ **Real-time sync** - Events appear in 1-3 seconds
✅ **Automatic WhatsApp** - Confirmation messages sent instantly
✅ **No manual work** - Fully automated
✅ **Admin tools** - Monitor and control everything
✅ **Error handling** - Graceful failures and retries

---

**That's it! You're ready to go!** 🚀
