# Cash Management System - User Guide

## Overview

The Cash Management system provides a complete solution for tracking, reconciling, and reporting on all cash transactions in your venue. It ensures accountability, provides audit trails, and simplifies end-of-day cash reconciliation.

---

## Table of Contents

1. [Getting Started](#getting-started)
2. [For Employees](#for-employees)
3. [For Admins](#for-admins)
4. [Common Workflows](#common-workflows)
5. [Troubleshooting](#troubleshooting)
6. [Technical Details](#technical-details)

---

## Getting Started

### Initial Setup

**1. Run Database Migration**
```bash
npm run db:push
```

**2. Configure Venue Settings**
Insert venue timezone and currency (if not already set):
```sql
INSERT INTO venue_settings (venue_name, timezone, currency)
VALUES ('Your Venue Name', 'Asia/Kolkata', 'INR');
```

**3. Backfill Historical Data (Optional)**
```bash
# Preview what will be migrated
tsx backfill-cash-data.ts --dry-run

# Run the actual migration
tsx backfill-cash-data.ts --commit
```

**4. Access the Cash Page**
Navigate to `/cash` in your application.

---

## For Employees

### Viewing Your Cash

1. Log in to the application
2. Navigate to the **Cash** page
3. You'll see:
   - **Your cash totals** for today
   - **Unreconciled transactions** (cash you haven't handed in)
   - **Transaction history** with booking references

### Recording Manual Cash

If you receive cash that's not tied to a booking:

1. Click **"Add Manual Transaction"**
2. Enter the amount (e.g., 50.00)
3. Add a note explaining the cash source
4. Click **Submit**

Example: "Customer tip" or "Found cash in register"

### Handing In Cash (End of Day)

At the end of your shift:

1. Click **"Hand In Cash"** on your employee card
2. Review the list of **unreconciled transactions**
3. All transactions are **automatically selected**
4. The system calculates your **reported total** (sum of all transactions)
5. **Count your actual cash** and enter it as "Counted Total"
6. If there's a difference:
   - Enter a **reason** for the variance
   - Example: "₹10 short - customer walked away", "₹5 over - counting error"
7. Click **Submit Handin**

**What happens next:**
- Transactions are marked as **reconciled**
- Admin is notified to approve
- You can't submit another handin for the same date until this one is processed

### Best Practices

✅ **Count carefully** - Double-check your cash before submitting  
✅ **Be honest about variances** - Small discrepancies happen  
✅ **Hand in daily** - Don't accumulate multiple days  
✅ **Keep notes** - Record unusual situations immediately  
✅ **Check booking amounts** - Verify cash matches what you collected  

---

## For Admins

### Dashboard Overview

The Cash page shows you:
- **Total cash** for the selected date
- **Reconciled vs Unreconciled** amounts
- **Per-employee breakdowns**
- **Pending handins** awaiting approval

### Managing Employee Cash

**View All Employees:**
- Click "All Employees" filter
- See each employee's cash due, unreconciled amount, and last handin

**Drill Into Employee Details:**
1. Click on an employee card
2. View all their transactions
3. See booking links and payment sources
4. Review reconciliation history

### Approving Handins

When an employee submits a handin:

1. Navigate to **"Pending Handins"** section
2. Review the handin details:
   - Reported total (from system)
   - Counted total (what employee counted)
   - Variance amount and reason
3. **Approve** or **Request Recount**
4. If there's a variance:
   - You can create an **adjustment transaction** to correct it
   - Record the reason for audit purposes

### Creating Adjustments

To correct cash discrepancies:

1. Click **"Create Adjustment"**
2. Select the employee
3. Enter amount:
   - **Positive** to add cash to their total
   - **Negative** to reduce their total
4. Enter a **reason** (required)
5. Optional: Add admin note for internal records
6. Click **Submit**

**Common adjustment scenarios:**
- Variance from previous handin
- Found missing cash
- Correcting data entry error
- Refund not properly recorded

### Creating Float Transactions

To give employees starting cash (petty cash/change):

1. Click **"Create Float"**
2. Select employee
3. Enter amount (e.g., 500.00 for ₹500)
4. Add note (e.g., "Opening float for afternoon shift")
5. Click **Submit**

**Note:** Float is added to employee's cash total. They should return it at end of shift.

### Exporting Reports

For accounting, reconciliation, or record-keeping:

1. Click **"Export"** button
2. Select date range (e.g., January 1 - January 31)
3. Choose format: **CSV** or **JSON**
4. Optional: Filter by specific employee
5. Click **Download**

**Export includes:**
- All transactions with timestamps
- Handin records
- Variances and reasons
- Employee information

### Real-Time Monitoring

The dashboard updates automatically:
- New transactions appear immediately
- Handin submissions show up in real-time
- No need to refresh the page

---

## Common Workflows

### End-of-Day Reconciliation

**Employee Side:**
1. Complete all bookings and record all cash
2. Navigate to Cash page
3. Submit handin with actual counted amount

**Admin Side:**
1. Review all pending handins
2. Approve handins with no/acceptable variance
3. Follow up on large variances
4. Create adjustments if needed
5. Export daily report for accounting

### Handling Refunds

When a customer gets a cash refund:

**Automatically (via booking system):**
- Refund is recorded in booking
- Negative cash transaction is created automatically
- Shows up in employee's cash total (reduces amount due)

**Manually (for historical refunds):**
1. Admin creates an adjustment transaction
2. Use negative amount (e.g., -50.00 for ₹50 refund)
3. Link to booking ID in notes
4. Record reason for refund

### Monthly Reconciliation

1. Export cash data for entire month
2. Compare with:
   - Daily Income records
   - Bank deposits
   - Booking totals
3. Investigate any discrepancies
4. Create adjustment transactions to correct
5. Generate variance report for management

### Handling Late Handins

If employee forgets to hand in cash:

1. Employee can submit handin for previous date
2. Must provide reason for late submission
3. Admin reviews and flags for follow-up
4. Consider policy around late handins

---

## Troubleshooting

### "Pending handin already exists"

**Problem:** You try to submit a handin but get an error.

**Solution:**
1. Check if you already submitted one for this date
2. Contact admin to process existing handin
3. Once approved/reconciled, you can submit a new one

### Variance Won't Accept

**Problem:** System rejects your handin due to variance.

**Solution:**
1. Ensure you've entered a **variance reason**
2. Reason is required if counted ≠ reported
3. Be specific: "₹20 short - customer left before paying full amount"

### Transaction Not Showing

**Problem:** You collected cash but it's not in the system.

**Solution:**
1. Check if booking was properly saved
2. Verify cash amount was entered in booking
3. Contact admin if transaction is genuinely missing
4. Admin can create manual transaction or adjustment

### Wrong Date Showing

**Problem:** Transactions appear on wrong date.

**Solution:**
- System uses **venue timezone** for dates
- Check venue settings (default: Asia/Kolkata)
- Transaction created at 11:59 PM might show on next day
- Contact admin if timezone setting is incorrect

### Can't Export Data

**Problem:** Export button doesn't work.

**Solution:**
1. Ensure you have **admin permissions**
2. Check date range is valid
3. Try smaller date range if exporting large dataset
4. Clear browser cache and retry

---

## Technical Details

### Date Handling

All dates use the **venue timezone** configured in `venue_settings`:
- Default: `Asia/Kolkata`
- "Today" means today in venue timezone, not browser timezone
- Transactions are stored in UTC but displayed in venue timezone

### Amount Precision

- All amounts stored as **integer cents** (e.g., 10050 = ₹100.50)
- Prevents floating-point rounding errors
- Frontend displays formatted currency

### Audit Trail

Every action creates an activity log:
- Transaction creation (who, when, amount)
- Handin submission (employee, totals, variance)
- Admin approvals (who approved, when)
- Adjustments (admin, reason, amount)

### Concurrency Protection

- Only **one pending handin** per employee per date
- Prevents duplicate submissions
- Transactions can't be reconciled twice
- Database constraints ensure data integrity

### Security

- **Role-based access:** Employees see only their data
- **Admin-only actions:** Adjustments, approvals, exports
- **Session-based auth:** All endpoints require login
- **Input validation:** Server-side validation on all inputs

---

## Database Schema

### cash_transactions
- Individual cash movements
- Links to bookings and employees
- Tracks reconciliation status

### cash_handins
- End-of-day reconciliation records
- Stores reported vs counted totals
- Tracks variance and status

### cash_handin_items
- Links handins to specific transactions
- Enables transaction-level audit

### venue_settings
- Stores timezone and currency config
- Controls date interpretation

---

## Maintenance

### Daily Tasks

- [ ] Monitor pending handins
- [ ] Approve handins
- [ ] Investigate variances > ₹100
- [ ] Export daily report

### Weekly Tasks

- [ ] Review variance trends
- [ ] Follow up on repeated discrepancies
- [ ] Reconcile with bank deposits
- [ ] Archive exports

### Monthly Tasks

- [ ] Generate monthly cash report
- [ ] Reconcile with accounting system
- [ ] Review employee performance
- [ ] Update procedures if needed

---

## Support

### Common Questions

**Q: What if I lose track of cash?**
A: Contact admin immediately. They can review transaction history and create adjustment.

**Q: Can I change a submitted handin?**
A: No. Contact admin to reject it, then resubmit with correct information.

**Q: How long is cash data stored?**
A: Indefinitely. All transactions are preserved for audit.

**Q: Can I hand in cash from multiple dates at once?**
A: No. Each date requires a separate handin for clear reconciliation.

**Q: What happens if the system goes down?**
A: Record transactions manually. Admin can backfill data later using booking records.

### Contact

For technical issues or questions:
- Check this documentation first
- Contact your admin
- For system issues, contact IT support

---

## Changelog

### Version 1.0 (Initial Release)
- Complete cash tracking system
- Employee handins with variance tracking
- Admin approvals and adjustments
- Real-time updates via SSE
- CSV/JSON exports
- Full audit trails
- Timezone-aware date handling
- Concurrency protection

---

## License

Internal use only. Confidential financial data handling system.
