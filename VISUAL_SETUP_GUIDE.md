# 📊 Visual Setup Guide - WhatsApp Reminder System

## 🎯 Current Situation

```
┌─────────────────────────────────────────────────────────┐
│  YOUR APPLICATION                                        │
│  ┌───────────────────────────────────────────────────┐  │
│  │  ❌ ERROR: column "confirmation_sent" not found   │  │
│  │  ❌ ERROR: column "reminder_day_before_sent"...   │  │
│  │  ❌ Bookings page not loading                     │  │
│  └───────────────────────────────────────────────────┘  │
│                                                          │
│  WHY? Database missing new columns                      │
└─────────────────────────────────────────────────────────┘
```

## ✅ After Running Migration

```
┌─────────────────────────────────────────────────────────┐
│  YOUR APPLICATION                                        │
│  ┌───────────────────────────────────────────────────┐  │
│  │  ✅ All pages loading correctly                   │  │
│  │  ✅ Bookings page working                         │  │
│  │  ✅ Reminder system active                        │  │
│  └───────────────────────────────────────────────────┘  │
│                                                          │
│  Database has all required columns                      │
└─────────────────────────────────────────────────────────┘
```

---

## 🔄 Migration Process

```
┌──────────────┐
│ STEP 1       │
│ Stop Server  │  Press Ctrl+C
└──────┬───────┘
       │
       ▼
┌──────────────────────────────────────────────┐
│ STEP 2                                        │
│ Run Migration                                 │
│                                               │
│ $ node run-reminder-migration.js             │
│                                               │
│ Output:                                       │
│ 🔄 Starting migration...                     │
│ ✅ Migration completed!                      │
│ ✅ 8 columns added                           │
│ ✅ 4 indexes created                         │
│ ✅ Data migrated                             │
└──────┬───────────────────────────────────────┘
       │
       ▼
┌──────────────┐
│ STEP 3       │
│ Restart App  │  npm run dev
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ ✅ FIXED!    │
└──────────────┘
```

---

## 📊 Database Changes

### Before Migration
```
bookings table
├── id
├── customer_name
├── phone_number
├── theatre_name
├── booking_date
├── time_slot
└── ... (other existing columns)
```

### After Migration
```
bookings table
├── id
├── customer_name
├── phone_number
├── theatre_name
├── booking_date
├── time_slot
├── ... (other existing columns)
│
├── ✨ confirmation_sent          (NEW)
├── ✨ reminder_day_before_sent   (NEW)
├── ✨ reminder_one_hour_sent     (NEW)
├── ✨ reminder_half_hour_sent    (NEW)
├── ✨ booking_created_at         (NEW)
├── ✨ show_date                  (NEW)
├── ✨ show_start_time            (NEW)
└── ✨ show_end_time              (NEW)
```

---

## 🔄 Complete System Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    GOOGLE CALENDAR                           │
│              Event: "Screen-1 - 2 guests -                   │
│              Test User (9876543210)"                         │
│              Time: 2024-11-16T09:30:00Z (UTC)               │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│              CALENDAR EVENT PROCESSOR                        │
│              ┌─────────────────────────────┐                │
│              │ Convert UTC → IST           │                │
│              │ 9:30 AM UTC → 3:00 PM IST  │                │
│              └─────────────────────────────┘                │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   CREATE BOOKING                             │
│  ┌────────────────────────────────────────────────────┐    │
│  │ customer_name: "Test User"                         │    │
│  │ phone_number: "9876543210"                         │    │
│  │ show_date: "2024-11-16"                           │    │
│  │ show_start_time: "15:00" (3:00 PM IST)           │    │
│  │ confirmation_sent: false                           │    │
│  │ reminder_day_before_sent: false                    │    │
│  │ reminder_one_hour_sent: false                      │    │
│  │ reminder_half_hour_sent: false                     │    │
│  └────────────────────────────────────────────────────┘    │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│              IMMEDIATE CONFIRMATION                          │
│  ┌────────────────────────────────────────────────────┐    │
│  │ Send WhatsApp: "Hi Test User, your booking        │    │
│  │ at Screen-1 is confirmed for 16/11/2024           │    │
│  │ at 3:00 PM. Total: ₹2000. Thank you! - Rosae"    │    │
│  └────────────────────────────────────────────────────┘    │
│              Update: confirmation_sent = true               │
└─────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                  CLOUD SCHEDULER                             │
│                                                              │
│  ┌──────────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │ Day-Before       │  │ 1-Hour       │  │ 30-Minute    │ │
│  │ Daily 12 PM IST  │  │ Every 5 min  │  │ Every 5 min  │ │
│  └────────┬─────────┘  └──────┬───────┘  └──────┬───────┘ │
└───────────┼────────────────────┼──────────────────┼─────────┘
            │                    │                  │
            ▼                    ▼                  ▼
┌───────────────────┐  ┌─────────────────┐  ┌──────────────┐
│ Nov 15, 12 PM IST │  │ Nov 16, 2 PM IST│  │ Nov 16, 2:30 │
│ "Your show is     │  │ "Show starts in │  │ "Show starts │
│ tomorrow at 3 PM" │  │ 1 hour at 3 PM" │  │ in 30 min"   │
└───────────────────┘  └─────────────────┘  └──────────────┘
```

---

## 🎯 Reminder Timing Examples

### Example 1: Normal Booking
```
Booking Created: Nov 14, 10:00 AM IST
Show Time: Nov 16, 3:00 PM IST

Timeline:
Nov 15, 12:00 PM IST  →  ✅ Day-before reminder sent
Nov 16, 2:00 PM IST   →  ✅ 1-hour reminder sent
Nov 16, 2:30 PM IST   →  ✅ 30-minute reminder sent
Nov 16, 3:00 PM IST   →  🎬 Show starts
```

### Example 2: Same-Day Booking
```
Booking Created: Nov 16, 10:00 AM IST
Show Time: Nov 16, 3:00 PM IST

Timeline:
Nov 16, 10:00 AM IST  →  ✅ Confirmation sent
Nov 16, 12:00 PM IST  →  ❌ Day-before skipped (already today)
Nov 16, 2:00 PM IST   →  ✅ 1-hour reminder sent
Nov 16, 2:30 PM IST   →  ✅ 30-minute reminder sent
Nov 16, 3:00 PM IST   →  🎬 Show starts
```

### Example 3: Late Booking
```
Booking Created: Nov 16, 2:58 PM IST
Show Time: Nov 16, 3:00 PM IST

Timeline:
Nov 16, 2:58 PM IST   →  ✅ Confirmation sent
Nov 16, 2:58 PM IST   →  ❌ Day-before skipped
Nov 16, 2:58 PM IST   →  ❌ 1-hour skipped (too late)
Nov 16, 2:58 PM IST   →  ✅ 30-minute sent (within window)
Nov 16, 3:00 PM IST   →  🎬 Show starts
```

### Example 4: Very Late Booking
```
Booking Created: Nov 16, 2:59 PM IST
Show Time: Nov 16, 3:00 PM IST

Timeline:
Nov 16, 2:59 PM IST   →  ✅ Confirmation sent
Nov 16, 2:59 PM IST   →  ❌ All reminders skipped (too late)
Nov 16, 3:00 PM IST   →  🎬 Show starts
```

---

## 🔐 Security Flow

```
┌─────────────────────────────────────────────────────────┐
│           CLOUD SCHEDULER JOB                            │
│  POST /api/reminders/day-before                         │
│  Header: X-ROSAE-SECRET: abc123xyz789                   │
└────────────────────────┬────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────┐
│           REMINDER ENDPOINT                              │
│  ┌────────────────────────────────────────────────┐    │
│  │ Check X-ROSAE-SECRET header                    │    │
│  │                                                 │    │
│  │ If matches → ✅ Process request                │    │
│  │ If wrong   → ❌ Return 401 Unauthorized        │    │
│  └────────────────────────────────────────────────┘    │
└────────────────────────┬────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────┐
│           REMINDER SERVICE                               │
│  1. Query database for eligible bookings                │
│  2. Send WhatsApp via webhook                           │
│  3. Update reminder flags                               │
│  4. Return statistics                                   │
└─────────────────────────────────────────────────────────┘
```

---

## 📊 Monitoring Dashboard (Conceptual)

```
┌─────────────────────────────────────────────────────────┐
│  REMINDER SYSTEM STATUS                                  │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  System Status: ✅ ACTIVE                               │
│  Timezone: Asia/Kolkata (IST)                           │
│                                                          │
│  ┌────────────────────────────────────────────────┐    │
│  │ STATISTICS                                      │    │
│  │                                                 │    │
│  │ Total Bookings:           150                  │    │
│  │ Confirmations Sent:       145  (97%)           │    │
│  │ Day-Before Sent:          89   (59%)           │    │
│  │ 1-Hour Sent:              92   (61%)           │    │
│  │ 30-Minute Sent:           88   (59%)           │    │
│  │ Pending Confirmations:    5                    │    │
│  └────────────────────────────────────────────────┘    │
│                                                          │
│  ┌────────────────────────────────────────────────┐    │
│  │ CONFIGURATION                                   │    │
│  │                                                 │    │
│  │ ✅ REMINDER_SECRET configured                  │    │
│  │ ✅ Confirmation webhook configured             │    │
│  │ ✅ Day-before webhook configured               │    │
│  │ ✅ 1-hour webhook configured                   │    │
│  │ ✅ 30-minute webhook configured                │    │
│  └────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────┘
```

---

## 🎯 Quick Action Guide

### 🚨 Fix Errors (NOW)
```bash
# 1. Stop server
Ctrl+C

# 2. Run migration
node run-reminder-migration.js

# 3. Restart
npm run dev
```

### ⚙️ Configure (NEXT)
```bash
# 1. Generate secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 2. Update .env
REMINDER_SECRET=<generated-secret>
CONFIRMATION_WEBHOOK_URL=<your-url>
DAY_BEFORE_WEBHOOK_URL=<your-url>
ONE_HOUR_WEBHOOK_URL=<your-url>
HALF_HOUR_WEBHOOK_URL=<your-url>

# 3. Restart
npm run dev
```

### 🧪 Test (THEN)
```bash
# Test status
curl -X GET http://localhost:5000/api/reminders/status \
  -H "X-ROSAE-SECRET: your-secret"

# Test day-before
curl -X POST http://localhost:5000/api/reminders/day-before \
  -H "X-ROSAE-SECRET: your-secret"
```

### 🚀 Deploy (FINALLY)
```bash
# 1. Set up Cloud Scheduler
gcloud scheduler jobs create http rosae-day-before-reminders ...

# 2. Monitor
gcloud logging read "resource.type=cloud_scheduler_job"

# 3. Verify
curl https://your-domain.com/api/reminders/status
```

---

## ✅ Success Indicators

### ✅ Migration Successful
```
✅ Migration completed successfully!
✅ 8 new columns added
✅ 4 indexes created
✅ Data migrated
```

### ✅ Application Working
```
✅ No "column does not exist" errors
✅ Bookings page loads
✅ Application starts without crashes
```

### ✅ Reminders Working
```
✅ Status endpoint returns 200
✅ Test bookings receive confirmation
✅ Reminders sent at correct times
✅ WhatsApp messages delivered
```

---

## 🎉 Final Result

```
┌─────────────────────────────────────────────────────────┐
│  FULLY FUNCTIONAL REMINDER SYSTEM                        │
│                                                          │
│  ✅ Automatic confirmations                             │
│  ✅ Day-before reminders (12 PM IST)                    │
│  ✅ 1-hour reminders (every 5 min)                      │
│  ✅ 30-minute reminders (every 5 min)                   │
│  ✅ Timezone conversion (UTC → IST)                     │
│  ✅ Individual webhook tracking                         │
│  ✅ Secure authentication                               │
│  ✅ Edge case handling                                  │
│  ✅ Comprehensive monitoring                            │
│                                                          │
│  🎬 Your customers never miss a show!                   │
└─────────────────────────────────────────────────────────┘
```

---

**Start now:** `node run-reminder-migration.js` 🚀
