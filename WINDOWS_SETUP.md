# Windows Setup Guide
## Real-Time Google Calendar → WhatsApp Automation

Quick setup guide specifically for Windows users.

---

## ✅ Step 1: Database Migration (COMPLETED!)

You've already run the migration successfully! ✅

The following were created:
- ✅ `calendar_watch_channels` table
- ✅ `calendar_sync_logs` table  
- ✅ `google_event_id` column added to `bookings` table
- ✅ All indexes created

---

## 📝 Step 2: Update Your .env File

Open your `.env` file and add these lines at the end:

```bash
# ============================================================================
# Real-Time Calendar Sync Configuration
# ============================================================================

# TurboDev WhatsApp API
TURBODEV_API_URL=https://api.turbodev.ai/api/organizations/68c25929450ec2ea1f50af71/integrations/genericWebhook/69173c6e0733b0252f07b7fa/webhook
TURBODEV_API_TOKEN=none
WHATSAPP_ENABLED=true

# Calendar Watch Configuration
CALENDAR_WATCH_ENABLED=true
CALENDAR_SYNC_WINDOW_DAYS=30

# Base URL - UPDATE THIS!
# For local development, use ngrok (see step 3)
# BASE_URL=https://your-ngrok-url.ngrok.io
# PUBLIC_BASE_URL=https://your-ngrok-url.ngrok.io
# GOOGLE_REDIRECT_URI=https://your-ngrok-url.ngrok.io/api/webhooks/booking
```

**IMPORTANT**: You need to fix your BASE_URL (currently set to `https://localhost:5000` which won't work)

---

## 🌐 Step 3: Set Up HTTPS URL (Required!)

Google Calendar webhooks require HTTPS. For local development, use ngrok:

### Install ngrok:

**Option A - Using npm**:
```powershell
npm install -g ngrok
```

**Option B - Download**:
1. Go to https://ngrok.com/download
2. Download Windows version
3. Extract to a folder
4. Add to PATH or run from that folder

### Start ngrok:

```powershell
# Start your server first
npm start

# In a NEW PowerShell window, run:
ngrok http 5000

# You'll see output like:
# Forwarding  https://abc123.ngrok.io -> http://localhost:5000
```

### Update .env with ngrok URL:

Copy the HTTPS URL from ngrok (e.g., `https://abc123.ngrok.io`) and update your `.env`:

```bash
BASE_URL=https://abc123.ngrok.io
PUBLIC_BASE_URL=https://abc123.ngrok.io
GOOGLE_REDIRECT_URI=https://abc123.ngrok.io/api/webhooks/booking
```

**Save the file!**

---

## 🚀 Step 4: Restart Your Server

```powershell
# Stop the server (Ctrl+C)
# Start it again
npm start
```

**Look for this message in the logs**:
```
✅ Google Calendar watch initialized successfully
```

**If you see**:
```
⚠️ Calendar watch requires HTTPS webhook URL
```
Then your BASE_URL is not HTTPS. Go back to Step 3.

---

## 🧪 Step 5: Test Everything

### Test 1: Check Watch Channel Status

```powershell
curl http://localhost:5000/api/admin/calendar/watch/status
```

**Expected**: Should show `"isActive": true`

### Test 2: Test WhatsApp

```powershell
curl -X POST http://localhost:5000/api/test/whatsapp/send `
  -H "Content-Type: application/json" `
  -d '{\"phoneNumber\": \"9876543210\"}'
```

**Expected**: Should show `"success": true`

### Test 3: Create Calendar Event

1. Go to your Google Calendar
2. Create a new event:
   - **Title**: `Screen-1 - 2 guests`
   - **Description**: 
     ```
     Booking: Test User
     Paid: 500
     9876543210
     ```
   - **Time**: Any future time

3. **Wait 1-3 seconds**

4. **Check your dashboard** - booking should appear!

5. **Check WhatsApp** - message should be sent!

---

## 🔍 Verify Database Tables

To verify the migration worked, connect to your database:

```powershell
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d rosae_db
```

Then run:

```sql
-- Check tables exist
\dt calendar_watch_channels
\dt calendar_sync_logs

-- Check bookings has new column
\d bookings

-- Should see google_event_id column

-- Exit
\q
```

---

## 📋 Quick Checklist

- [x] Database migration completed ✅
- [ ] Added TurboDev config to .env
- [ ] Added Calendar Watch config to .env
- [ ] Installed ngrok
- [ ] Started ngrok and got HTTPS URL
- [ ] Updated BASE_URL in .env with ngrok URL
- [ ] Restarted server
- [ ] Saw "✅ Google Calendar watch initialized successfully"
- [ ] Tested watch status endpoint
- [ ] Tested WhatsApp endpoint
- [ ] Created test calendar event
- [ ] Booking appeared in dashboard
- [ ] WhatsApp message sent

---

## 🚨 Common Windows Issues

### Issue: "psql is not recognized"

**Fix**: Use full path to psql:
```powershell
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d rosae_db
```

### Issue: "ngrok is not recognized"

**Fix**: Either:
1. Install via npm: `npm install -g ngrok`
2. Or use full path: `C:\path\to\ngrok.exe http 5000`

### Issue: PowerShell execution policy error

**Fix**:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Issue: Port 5000 already in use

**Fix**:
```powershell
# Find process using port 5000
netstat -ano | findstr :5000

# Kill the process (replace PID with actual process ID)
taskkill /PID <PID> /F
```

---

## 🎉 Success!

If all tests pass, your real-time calendar sync is working!

**What happens now**:
1. Booking created on website → Google Calendar event
2. Google Calendar event → Webhook notification (1-3 seconds)
3. System receives webhook → Creates booking in dashboard
4. Booking created → WhatsApp message sent automatically

**No manual work needed!** 🚀

---

## 📞 Need Help?

Check these files for more details:
- `SETUP_INSTRUCTIONS.md` - Detailed setup guide
- `CONFIGURATION_GUIDE.md` - Configuration details
- `QUICK_START.md` - Quick reference
- `DEPLOYMENT_CHECKLIST.md` - Production deployment

Or check server logs for specific error messages.
