# Setup Instructions for Your System
## Real-Time Google Calendar → WhatsApp Automation

Based on your current `.env` file, here's exactly what you need to do:

---

## 🚨 CRITICAL: Fix HTTPS Issue First

### Problem:
Your current `.env` has:
```bash
BASE_URL=https://localhost:5000
```

**This won't work!** `localhost` cannot use HTTPS, and Google Calendar webhooks require HTTPS.

### Solution - Choose ONE:

#### Option A: Local Development (Use ngrok)

1. **Install ngrok** (if not already installed):
   ```bash
   npm install -g ngrok
   # OR download from https://ngrok.com/download
   ```

2. **Start your server**:
   ```bash
   npm start
   ```

3. **In a new terminal, start ngrok**:
   ```bash
   ngrok http 5000
   ```

4. **Copy the HTTPS URL** (looks like: `https://abc123.ngrok.io`)

5. **Update your `.env` file**:
   ```bash
   BASE_URL=https://abc123.ngrok.io
   PUBLIC_BASE_URL=https://abc123.ngrok.io
   GOOGLE_REDIRECT_URI=https://abc123.ngrok.io/api/webhooks/booking
   ```

6. **Restart your server** (Ctrl+C and `npm start` again)

#### Option B: Production (Use your real domain)

If you have a domain with SSL:

```bash
BASE_URL=https://yourdomain.com
PUBLIC_BASE_URL=https://yourdomain.com
GOOGLE_REDIRECT_URI=https://yourdomain.com/api/webhooks/booking
```

---

## 📱 Step 1: Add TurboDev Configuration

Add these lines to your `.env` file:

```bash
# ============================================================================
# TurboDev WhatsApp Configuration
# ============================================================================
TURBODEV_API_URL=https://api.turbodev.ai/api/organizations/68c25929450ec2ea1f50af71/integrations/genericWebhook/69173c6e0733b0252f07b7fa/webhook
TURBODEV_API_TOKEN=none
WHATSAPP_ENABLED=true
```

**Note**: TurboDev webhooks typically don't require an API token. If yours does, replace `none` with your actual token.

---

## 📅 Step 2: Add Calendar Watch Configuration

Add these lines to your `.env` file:

```bash
# ============================================================================
# Calendar Watch Configuration
# ============================================================================
CALENDAR_WATCH_ENABLED=true
CALENDAR_SYNC_WINDOW_DAYS=30
```

---

## ✅ Step 3: Verify Your Complete .env File

Your `.env` should now have these key sections:

```bash
# Database (✅ Already configured)
DATABASE_URL=postgresql://postgres:admin@localhost:5432/rosae_db
NODE_ENV=production

# Google OAuth (✅ Already configured)
GOOGLE_CLIENT_ID=YOUR_CLIENT_ID
GOOGLE_CLIENT_SECRET=YOUR_CLIENT_SECRET
GOOGLE_REDIRECT_URI=https://YOUR-NGROK-URL.ngrok.io/api/webhooks/booking  # ⚠️ UPDATE THIS
GOOGLE_ACCESS_TOKEN=YOUR_ACCESS_TOKEN
GOOGLE_REFRESH_TOKEN=YOUR_REFRESH_TOKEN

# Base URLs (⚠️ UPDATE THESE)
BASE_URL=https://YOUR-NGROK-URL.ngrok.io
PUBLIC_BASE_URL=https://YOUR-NGROK-URL.ngrok.io

# TurboDev WhatsApp (✅ ADD THESE)
TURBODEV_API_URL=https://api.turbodev.ai/api/organizations/68c25929450ec2ea1f50af71/integrations/genericWebhook/69173c6e0733b0252f07b7fa/webhook
TURBODEV_API_TOKEN=none
WHATSAPP_ENABLED=true

# Calendar Watch (✅ ADD THESE)
CALENDAR_WATCH_ENABLED=true
CALENDAR_SYNC_WINDOW_DAYS=30

# Session & Security (✅ Already configured)
SESSION_SECRET=rosae-dev-secret-key-2024
JWT_SECRET=rosae-secret-key-2024
PORT=5000
COOKIE_SECURE=false
```

---

## 🗄️ Step 4: Run Database Migration

Run the migration to create new tables:

```bash
# For PostgreSQL
psql postgresql://postgres:admin@localhost:5432/rosae_db < server/migrations/001_add_calendar_watch_tables.sql

# OR if psql is not in PATH, use full command:
"C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d rosae_db -f server/migrations/001_add_calendar_watch_tables.sql
```

This will create:
- `calendar_watch_channels` table
- `calendar_sync_logs` table
- Add `google_event_id` column to `bookings` table

---

## 🚀 Step 5: Start the Server

```bash
npm start
```

**Look for these messages in the logs**:

✅ **Success messages**:
```
✅ Google Calendar watch initialized successfully
Watch channel established successfully: { channelId: '...', resourceId: '...', expiration: ... }
```

❌ **Error messages** (and how to fix):

1. **"Calendar watch requires HTTPS webhook URL"**
   - Fix: Update BASE_URL to use ngrok HTTPS URL

2. **"No Google tokens found in storage"**
   - Your tokens are in .env, they need to be in the database
   - Solution: See Step 6 below

3. **"TurboDev API not configured"**
   - Fix: Add TURBODEV_API_URL to .env

---

## 🔐 Step 6: Initialize Google Tokens in Database

Your Google tokens are in `.env` but need to be in the database. The system should do this automatically, but if not:

### Option A: Let the system initialize (automatic)

The system has `initializeGoogleTokens()` that runs on startup. Check logs for:
```
Google tokens already exist in storage
```

### Option B: Manual initialization (if needed)

If tokens aren't loading, you can manually insert them:

```sql
-- Connect to your database
psql postgresql://postgres:admin@localhost:5432/rosae_db

-- Insert tokens
INSERT INTO google_tokens (
  access_token, 
  refresh_token, 
  expiry_date, 
  token_type
) VALUES (
  'YOUR_ACCESS_TOKEN',
  'YOUR_REFRESH_TOKEN',
  1735200000000,
  'Bearer'
)
ON CONFLICT (id) DO UPDATE SET
  access_token = EXCLUDED.access_token,
  refresh_token = EXCLUDED.refresh_token,
  expiry_date = EXCLUDED.expiry_date,
  token_type = EXCLUDED.token_type;
```

---

## 🧪 Step 7: Test the System

### Test 1: Check Watch Channel Status

```bash
curl http://localhost:5000/api/admin/calendar/watch/status
```

**Expected response**:
```json
{
  "success": true,
  "isActive": true,
  "channelId": "rosae-calendar-watch-...",
  "expiresAt": 1234567890,
  "timeUntilExpiration": 86400000
}
```

### Test 2: Test WhatsApp

```bash
curl -X POST http://localhost:5000/api/test/whatsapp/send \
  -H "Content-Type: application/json" \
  -d "{\"phoneNumber\": \"9876543210\"}"
```

**Expected response**:
```json
{
  "success": true,
  "message": "Message sent: sent"
}
```

### Test 3: Create Test Calendar Event

1. Go to your Google Calendar
2. Create a new event with this format:

**Title**: `Screen-1 - 2 guests`

**Description**:
```
Booking: Test User
Paid: 500
9876543210
```

**Time**: Any future time

3. **Wait 1-3 seconds**

4. **Check your dashboard** - the booking should appear automatically!

5. **Check WhatsApp** - the customer should receive a confirmation message

---

## 🔍 Troubleshooting

### Issue: Watch channel not initializing

**Check**:
```bash
# View server logs
# Look for error messages

# Check if BASE_URL is HTTPS
echo $BASE_URL  # Should start with https://
```

**Fix**:
- Ensure BASE_URL uses HTTPS (ngrok URL)
- Restart server after changing .env

### Issue: WhatsApp not sending

**Check**:
```bash
# Test WhatsApp endpoint
curl -X POST http://localhost:5000/api/test/whatsapp/send \
  -H "Content-Type: application/json" \
  -d "{\"phoneNumber\": \"9876543210\"}"
```

**Fix**:
- Verify TURBODEV_API_URL is correct
- Check TurboDev dashboard for webhook logs
- Check server logs for specific error

### Issue: Bookings not created from calendar events

**Check**:
```bash
# View sync logs
curl http://localhost:5000/api/admin/calendar/sync/logs
```

**Fix**:
- Ensure event format matches expected format
- Check theater name is in your configuration
- Check phone number is 10 digits

---

## 📋 Quick Checklist

Before testing, verify:

- [ ] ngrok running (if local dev)
- [ ] BASE_URL updated to ngrok HTTPS URL
- [ ] TURBODEV_API_URL added to .env
- [ ] CALENDAR_WATCH_ENABLED=true in .env
- [ ] Database migration completed
- [ ] Server restarted after .env changes
- [ ] Watch channel initialized (check logs)
- [ ] WhatsApp test successful
- [ ] Calendar event test successful

---

## 🎉 Success!

If all tests pass, your system is ready! 

**What happens now**:
1. Create booking on website → Creates Google Calendar event
2. Google Calendar event created → Webhook notification sent (1-3 seconds)
3. System receives webhook → Creates booking in dashboard
4. Booking created → WhatsApp message sent automatically

**No manual intervention needed!** 🚀

---

## 📞 Need Help?

1. Check server logs for errors
2. Check sync logs: `curl http://localhost:5000/api/admin/calendar/sync/logs`
3. Check watch status: `curl http://localhost:5000/api/admin/calendar/watch/status`
4. Review `CONFIGURATION_GUIDE.md` for detailed explanations
