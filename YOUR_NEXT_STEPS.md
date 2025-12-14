# Your Next Steps - Real-Time Calendar Sync Setup

## ✅ What's Already Done

1. ✅ **Database migration completed** - All tables created
2. ✅ **login_tracker table fixed** - No more ID errors
3. ✅ **All code implemented** - 15 files created, 6 files modified
4. ✅ **Google credentials configured** - Already in your .env
5. ✅ **Database configured** - PostgreSQL connection working

---

## 📝 What You Need to Do Now (3 Steps)

### Step 1: Update Your .env File

Open your `.env` file and add these lines:

```bash
# ============================================================================
# Real-Time Calendar Sync - ADD THESE LINES
# ============================================================================

# TurboDev WhatsApp Configuration
TURBODEV_API_URL=https://api.turbodev.ai/api/organizations/68c25929450ec2ea1f50af71/integrations/genericWebhook/69173c6e0733b0252f07b7fa/webhook
TURBODEV_API_TOKEN=none
WHATSAPP_ENABLED=true

# Calendar Watch Configuration
CALENDAR_WATCH_ENABLED=true
CALENDAR_SYNC_WINDOW_DAYS=30
```

**Also update these existing lines** (change localhost to ngrok URL - see Step 2):

```bash
# CHANGE FROM:
BASE_URL=https://localhost:5000
PUBLIC_BASE_URL=https://localhost:5000
GOOGLE_REDIRECT_URI=https://localhost:5000/api/webhooks/booking

# CHANGE TO (after getting ngrok URL in Step 2):
BASE_URL=https://YOUR-NGROK-URL.ngrok.io
PUBLIC_BASE_URL=https://YOUR-NGROK-URL.ngrok.io
GOOGLE_REDIRECT_URI=https://YOUR-NGROK-URL.ngrok.io/api/webhooks/booking
```

---

### Step 2: Set Up ngrok (For HTTPS)

**Install ngrok**:
```powershell
npm install -g ngrok
```

**Start your server**:
```powershell
npm start
```

**In a NEW PowerShell window, start ngrok**:
```powershell
ngrok http 5000
```

**You'll see something like**:
```
Forwarding  https://abc123-def456.ngrok.io -> http://localhost:5000
```

**Copy that HTTPS URL** (e.g., `https://abc123-def456.ngrok.io`)

**Update your .env** with that URL (replace the 3 lines mentioned in Step 1)

---

### Step 3: Restart Server

```powershell
# Stop the server (Ctrl+C in the server terminal)

# Start it again
npm start
```

**Look for this message**:
```
✅ Google Calendar watch initialized successfully
Watch channel established successfully
```

**If you see this instead**:
```
⚠️ Calendar watch requires HTTPS webhook URL
```
Then go back to Step 2 and make sure you updated BASE_URL with the ngrok HTTPS URL.

---

## 🧪 Test Your Setup

### Test 1: Check Watch Status

```powershell
curl http://localhost:5000/api/admin/calendar/watch/status
```

**Expected output**:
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

```powershell
curl -X POST http://localhost:5000/api/test/whatsapp/send -H "Content-Type: application/json" -d '{\"phoneNumber\": \"9876543210\"}'
```

**Expected output**:
```json
{
  "success": true,
  "message": "Message sent: sent"
}
```

### Test 3: Create Calendar Event (The Real Test!)

1. **Go to your Google Calendar** (the one linked to your credentials)

2. **Create a new event**:
   - **Title**: `Screen-1 - 2 guests`
   - **Description**: 
     ```
     Booking: Test User
     Paid: 500
     9876543210
     ```
   - **Date/Time**: Any future date and time

3. **Wait 1-3 seconds**

4. **Check your dashboard** - The booking should appear automatically!

5. **Check the phone** - WhatsApp message should be sent to 9876543210

6. **Check sync logs**:
   ```powershell
   curl http://localhost:5000/api/admin/calendar/sync/logs
   ```

---

## 🎯 What Should Happen

**The Complete Flow**:

```
1. Create booking on website
   ↓
2. Booking creates Google Calendar event
   ↓
3. Google sends webhook notification (1-3 seconds)
   ↓
4. Your system receives webhook
   ↓
5. System fetches event details
   ↓
6. System creates booking in database
   ↓
7. System sends WhatsApp message via TurboDev
   ↓
8. Customer receives confirmation
   ↓
9. Booking appears in dashboard
```

**All automatic. No buttons. No refresh. No cron jobs.** ✨

---

## 🚨 Troubleshooting

### If watch channel doesn't initialize:

**Check**:
```powershell
# Is BASE_URL HTTPS?
echo $env:BASE_URL
# Should output: https://something.ngrok.io

# Is ngrok running?
# Check the ngrok terminal window
```

**Fix**: Make sure BASE_URL in .env is the ngrok HTTPS URL

### If WhatsApp doesn't send:

**Check**:
```powershell
# Test WhatsApp endpoint
curl -X POST http://localhost:5000/api/test/whatsapp/send -H "Content-Type: application/json" -d '{\"phoneNumber\": \"9876543210\"}'
```

**Check server logs** for TurboDev API errors

### If bookings don't appear:

**Check sync logs**:
```powershell
curl http://localhost:5000/api/admin/calendar/sync/logs
```

Look for errors in the logs

---

## 📞 Quick Reference

**Check watch status**:
```powershell
curl http://localhost:5000/api/admin/calendar/watch/status
```

**View sync logs**:
```powershell
curl http://localhost:5000/api/admin/calendar/sync/logs
```

**Restart watch channel**:
```powershell
curl -X POST http://localhost:5000/api/admin/calendar/watch/renew
```

**Test WhatsApp**:
```powershell
curl -X POST http://localhost:5000/api/test/whatsapp/send -H "Content-Type: application/json" -d '{\"phoneNumber\": \"9876543210\"}'
```

---

## 🎉 You're Ready!

Once you complete the 3 steps above and see the success messages, your real-time calendar sync is **LIVE**! 

Every calendar event will automatically:
- ✅ Sync to your dashboard (1-3 seconds)
- ✅ Send WhatsApp confirmation
- ✅ Be logged for audit trail
- ✅ Handle duplicates intelligently
- ✅ Respect locked bookings

**No manual work required!** 🚀

---

**Need help?** Check `WINDOWS_SETUP.md` for detailed Windows-specific instructions.
