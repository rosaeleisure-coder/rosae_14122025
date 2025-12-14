# Complete Setup Checklist - WhatsApp Reminder System

## 🎯 Current Status

✅ **Code Implementation**: 100% Complete  
⚠️ **Database Migration**: Needs to be run  
⏳ **Testing**: Pending  
⏳ **Deployment**: Pending  

---

## 📋 Step-by-Step Checklist

### Phase 1: Fix Current Errors (URGENT)

- [ ] **1.1 Stop your application**
  ```bash
  # Press Ctrl+C in your terminal
  ```

- [ ] **1.2 Run database migration**
  ```bash
  node run-reminder-migration.js
  ```
  
  **Expected output**: 
  - ✅ Migration completed successfully
  - ✅ 8 new columns added
  - ✅ 4 indexes created

- [ ] **1.3 Restart your application**
  ```bash
  npm run dev
  ```

- [ ] **1.4 Verify errors are gone**
  - Refresh your browser
  - Check that bookings page loads
  - No more "column does not exist" errors

---

### Phase 2: Configure Environment Variables

- [ ] **2.1 Update REMINDER_SECRET**
  
  Open `.env` and change:
  ```env
  REMINDER_SECRET=rosae-reminder-secret-2024-change-in-production
  ```
  
  To a secure value:
  ```bash
  # Generate secure secret (run this):
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

- [ ] **2.2 Configure webhook URLs**
  
  Update in `.env`:
  ```env
  CONFIRMATION_WEBHOOK_URL=https://your-actual-turbodev-url/confirmation
  DAY_BEFORE_WEBHOOK_URL=https://your-actual-turbodev-url/day-before
  ONE_HOUR_WEBHOOK_URL=https://your-actual-turbodev-url/one-hour
  HALF_HOUR_WEBHOOK_URL=https://your-actual-turbodev-url/half-hour
  ```

- [ ] **2.3 Restart application after changes**
  ```bash
  # Ctrl+C then
  npm run dev
  ```

---

### Phase 3: Test Locally

- [ ] **3.1 Test status endpoint**
  ```bash
  curl -X GET http://localhost:5000/api/reminders/status \
    -H "X-ROSAE-SECRET: your-secret-here"
  ```
  
  **Expected**: Status 200, shows system active

- [ ] **3.2 Test day-before endpoint**
  ```bash
  curl -X POST http://localhost:5000/api/reminders/day-before \
    -H "X-ROSAE-SECRET: your-secret-here" \
    -H "Content-Type: application/json"
  ```
  
  **Expected**: Status 200, shows processed count

- [ ] **3.3 Test 1-hour endpoint**
  ```bash
  curl -X POST http://localhost:5000/api/reminders/one-hour \
    -H "X-ROSAE-SECRET: your-secret-here" \
    -H "Content-Type: application/json"
  ```

- [ ] **3.4 Test 30-minute endpoint**
  ```bash
  curl -X POST http://localhost:5000/api/reminders/half-hour \
    -H "X-ROSAE-SECRET: your-secret-here" \
    -H "Content-Type: application/json"
  ```

- [ ] **3.5 Test with invalid secret**
  ```bash
  curl -X POST http://localhost:5000/api/reminders/day-before \
    -H "X-ROSAE-SECRET: wrong-secret"
  ```
  
  **Expected**: Status 401 Unauthorized

---

### Phase 4: Test with Real Booking

- [ ] **4.1 Create test booking via Google Calendar**
  - Create event for tomorrow at 3:00 PM
  - Title: "Screen-1 - 2 guests - Test User (9876543210)"
  - Wait for calendar sync

- [ ] **4.2 Verify booking in database**
  ```sql
  SELECT id, customer_name, phone_number, show_date, show_start_time,
         confirmation_sent, reminder_day_before_sent
  FROM bookings 
  WHERE customer_name = 'Test User';
  ```
  
  **Expected**: 
  - show_date populated
  - show_start_time populated
  - confirmation_sent = true (if phone number present)

- [ ] **4.3 Check application logs**
  ```bash
  # Look for confirmation logs
  tail -f logs/application.log | grep "confirmation"
  ```
  
  **Expected**: 
  - "Sending confirmation for booking..."
  - "Confirmation sent successfully..."

---

### Phase 5: Set Up Google Cloud Scheduler

- [ ] **5.1 Enable Cloud Scheduler API**
  ```bash
  gcloud services enable cloudscheduler.googleapis.com
  ```

- [ ] **5.2 Create day-before reminder job**
  ```bash
  gcloud scheduler jobs create http rosae-day-before-reminders \
    --schedule="0 12 * * *" \
    --time-zone="Asia/Kolkata" \
    --uri="https://your-domain.com/api/reminders/day-before" \
    --http-method=POST \
    --headers="X-ROSAE-SECRET=your-secret,Content-Type=application/json"
  ```

- [ ] **5.3 Create 1-hour reminder job**
  ```bash
  gcloud scheduler jobs create http rosae-one-hour-reminders \
    --schedule="*/5 * * * *" \
    --time-zone="Asia/Kolkata" \
    --uri="https://your-domain.com/api/reminders/one-hour" \
    --http-method=POST \
    --headers="X-ROSAE-SECRET=your-secret,Content-Type=application/json"
  ```

- [ ] **5.4 Create 30-minute reminder job**
  ```bash
  gcloud scheduler jobs create http rosae-half-hour-reminders \
    --schedule="*/5 * * * *" \
    --time-zone="Asia/Kolkata" \
    --uri="https://your-domain.com/api/reminders/half-hour" \
    --http-method=POST \
    --headers="X-ROSAE-SECRET=your-secret,Content-Type=application/json"
  ```

- [ ] **5.5 Verify jobs were created**
  ```bash
  gcloud scheduler jobs list
  ```

- [ ] **5.6 Test a job manually**
  ```bash
  gcloud scheduler jobs run rosae-day-before-reminders
  ```

---

### Phase 6: Monitor and Verify

- [ ] **6.1 Check Cloud Scheduler logs**
  ```bash
  gcloud logging read "resource.type=cloud_scheduler_job" --limit=10
  ```

- [ ] **6.2 Monitor application logs**
  ```bash
  tail -f logs/application.log | grep "reminder"
  ```

- [ ] **6.3 Check reminder statistics**
  ```bash
  curl -X GET https://your-domain.com/api/reminders/status \
    -H "X-ROSAE-SECRET: your-secret"
  ```

- [ ] **6.4 Verify WhatsApp messages are being sent**
  - Check TurboDev dashboard
  - Verify messages received on test phone

---

### Phase 7: Production Deployment

- [ ] **7.1 Update production environment variables**
  - Strong REMINDER_SECRET
  - Production webhook URLs
  - Production DATABASE_URL

- [ ] **7.2 Run migration on production database**
  ```bash
  # On production server
  node run-reminder-migration.js
  ```

- [ ] **7.3 Deploy application to production**
  ```bash
  git add .
  git commit -m "Add WhatsApp reminder system"
  git push origin main
  ```

- [ ] **7.4 Verify production deployment**
  - Check application is running
  - Test status endpoint
  - Verify no errors in logs

- [ ] **7.5 Update Cloud Scheduler with production URLs**
  ```bash
  gcloud scheduler jobs update http rosae-day-before-reminders \
    --uri="https://production-domain.com/api/reminders/day-before"
  ```

---

## 🎯 Success Criteria

### Immediate (After Phase 1)
- ✅ No database errors in application
- ✅ Bookings page loads correctly
- ✅ Application runs without crashes

### Short-term (After Phase 3)
- ✅ All reminder endpoints respond correctly
- ✅ Status endpoint shows system active
- ✅ Authentication works (401 for invalid secret)

### Medium-term (After Phase 4)
- ✅ New bookings get confirmation sent
- ✅ Database columns populated correctly
- ✅ Timezone conversion working (UTC → IST)

### Long-term (After Phase 6)
- ✅ Cloud Scheduler jobs running on schedule
- ✅ Reminders being sent at correct times
- ✅ WhatsApp messages delivered successfully
- ✅ No errors in production logs

---

## 📊 Progress Tracking

### Implementation Status
- [x] Database migration files created
- [x] Confirmation service implemented
- [x] Reminder service implemented
- [x] HTTP endpoints implemented
- [x] Calendar integration updated
- [x] Timezone conversion implemented
- [x] Individual webhook URLs supported
- [x] Documentation complete

### Deployment Status
- [ ] Database migration run
- [ ] Environment variables configured
- [ ] Local testing complete
- [ ] Cloud Scheduler configured
- [ ] Production deployment complete
- [ ] Monitoring set up

---

## 🚨 Current Priority

**STEP 1: Run the database migration NOW**

```bash
node run-reminder-migration.js
```

This will fix all the current errors and allow you to proceed with testing.

---

## 📚 Reference Documents

- **FIX_ERRORS_NOW.md** - Quick fix for current errors
- **RUN_MIGRATION_NOW.md** - Detailed migration instructions
- **TESTING_GUIDE.md** - Comprehensive testing procedures
- **CLOUD_SCHEDULER_CONFIG.md** - Scheduler setup guide
- **TIMEZONE_HANDLING.md** - Timezone conversion details
- **WEBHOOK_CONFIGURATION.md** - Webhook setup guide
- **FINAL_SUMMARY.md** - Complete implementation summary

---

## 💡 Quick Commands Reference

```bash
# Fix current errors
node run-reminder-migration.js

# Restart application
npm run dev

# Test status
curl -X GET http://localhost:5000/api/reminders/status \
  -H "X-ROSAE-SECRET: your-secret"

# Generate secure secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Check logs
tail -f logs/application.log | grep "reminder"

# List Cloud Scheduler jobs
gcloud scheduler jobs list
```

---

## ✅ Next Action

**Run this command now:**

```bash
node run-reminder-migration.js
```

Then check off the items in this checklist as you complete them!
