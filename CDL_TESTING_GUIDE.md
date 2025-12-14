# 🧪 CDL Feature - Testing Guide

## Quick Start

1. **Start the application:**
   ```bash
   npm run dev
   ```

2. **Login** to the staff panel

3. **Follow the test scenarios below**

---

## ✅ Test Scenario 1: Create CDL Link (Staff)

### Steps:
1. Navigate to **Bookings** page
2. Find any booking row
3. Click the **[CDL]** button in the Actions column
4. In the modal that opens:
   - Enter Cake Points: `800`
   - Enter Theme Points: `500`
   - Enter Decoration Points: `300`
5. Click **Generate Link**
6. Verify link is generated and copied to clipboard
7. Button should change to **[CDL↗]**

### Expected Result:
✅ Modal shows success message  
✅ Link is copied automatically  
✅ WhatsApp share button appears (if phone number exists)  
✅ Database record created in `cdl_links` table  
✅ Booking record updated with `cdlLinkId`  

---

## ✅ Test Scenario 2: Manage Themes (Staff)

### Steps:
1. Navigate to **Decorations** page (`/decorations`)
2. Click **Themes** tab
3. Click **Add Theme** button
4. Fill in:
   - Name: `Romantic Evening`
   - Description: `Perfect for dates`
   - Price: `500`
   - Check **Active** checkbox
5. Click **Save**
6. Verify theme appears in grid
7. Click **Edit** on the theme
8. Change price to `600`
9. Click **Save**
10. Verify price updated
11. Click **Delete**
12. Verify theme is marked inactive

### Expected Result:
✅ Theme created successfully  
✅ Theme appears in grid with correct details  
✅ Edit updates the theme  
✅ Delete deactivates (doesn't remove from database)  

---

## ✅ Test Scenario 3: Manage Cakes (Staff)

Same steps as themes but in **Cakes** tab:
- Add cake with name, description, price
- Edit existing cake
- Delete to deactivate

---

## ✅ Test Scenario 4: Manage Decorations (Staff)

Same steps as themes but in **Decorations** tab:
- Add decoration with name, category, description, price
- Test category filter dropdown
- Edit existing decoration
- Delete to deactivate

---

## ✅ Test Scenario 5: Customer CDL Wizard Flow

### Steps:
1. Copy the CDL link from Test Scenario 1
2. Open link in **incognito/private browser** (to simulate customer)
3. **Step 1 - Theme:**
   - See all active themes in grid
   - Click on "Romantic Evening"
   - Verify visual selection feedback (border turns red)
   - Click **Next**

4. **Step 2 - Cakes:**
   - See all active cakes
   - Click on 2-3 cakes to select them
   - Verify checkmarks appear
   - Click **Next**

5. **Step 3 - Decorations:**
   - See all active decorations
   - Select 2-3 decorations
   - Enter custom request: `Please add extra lights`
   - Click **Next**

6. **Step 4 - Review:**
   - Verify all selections are shown
   - Check points calculation:
     - Subtotal should show total price
     - Points used should show deductions
     - Final amount = Subtotal - Points
   - Enter customer name: `John Doe`
   - Enter phone: `9876543210`
   - Click **Submit**

7. **Step 5 - Success:**
   - See success checkmark
   - See confirmation message
   - See final amount (if any)

### Expected Result:
✅ All steps navigate smoothly  
✅ Selections are remembered when going back  
✅ Points are calculated correctly  
✅ Submission created in database  
✅ Booking marked as `cdlCompleted = true`  
✅ CDL link status changed to `completed`  

---

## ✅ Test Scenario 6: View Customer Orders (Staff)

### Steps:
1. After customer completes wizard (Test Scenario 5)
2. Go to **Decorations** page → **Customer Orders** tab
3. Find the submission in the table
4. Click **View Details**
5. Verify modal shows:
   - Customer name and phone
   - Selected theme with price
   - Selected cakes with points used
   - Selected decorations with points used
   - Total breakdown
   - Custom requests

6. If payment status is `pending`:
   - Click **Mark Paid**
   - Verify status changes to `completed`

### Expected Result:
✅ Submission appears in orders table  
✅ All details displayed correctly  
✅ Points breakdown matches wizard calculation  
✅ Mark Paid works correctly  

---

## ✅ Test Scenario 7: Filters & Search

### In Customer Orders tab:
1. Test payment status filter:
   - Select "Pending" - should show only pending payments
   - Select "Completed" - should show only completed
   - Select "Free" - should show free submissions

2. Test search:
   - Enter customer name - should filter results
   - Enter phone number - should filter results

### In Decorations tab:
1. Test category filter:
   - Select "Balloons" - should show only balloons
   - Select "Lights" - should show only lights
   - etc.

---

## ✅ Test Scenario 8: Edge Cases

### Test 1: Duplicate CDL Link
1. Click [CDL] button on a booking that already has a CDL link
2. Should show error: "CDL link already exists"

### Test 2: Invalid CDL Token
1. Try to access: `/cdl/invalidtoken123`
2. Should show error page: "Invalid Link"

### Test 3: Completed CDL Link
1. Try to access a CDL link that was already completed
2. Should show error: "This link has been completed"

### Test 4: Zero Final Amount
1. Create CDL link with points = total price of items
2. Customer selects items worth exactly the points
3. Final amount should be ₹0
4. Payment status should be `free`
5. Should skip payment step

---

## 📊 Database Verification

After each test, you can verify data in database:

```sql
-- Check CDL links
SELECT * FROM cdl_links;

-- Check submissions
SELECT * FROM cdl_submissions;

-- Check themes
SELECT * FROM cdl_themes;

-- Check cakes
SELECT * FROM cdl_cakes;

-- Check decorations
SELECT * FROM cdl_decorations;

-- Check bookings CDL fields
SELECT id, customerName, cdlLinkId, cdlCompleted, cdlSubmissionId FROM bookings WHERE cdlLinkId IS NOT NULL;
```

---

## 🐛 Common Issues & Solutions

### Issue: CDL button not appearing
**Solution:** Refresh the page, check if bookings data loaded

### Issue: Link not copying to clipboard
**Solution:** Browser might block clipboard access. Check browser permissions

### Issue: Images not showing
**Solution:** Check `uploads/cdl` folder exists and has proper permissions

### Issue: Theme/Cake/Decoration not showing in wizard
**Solution:** Make sure item is marked as **Active** in management page

---

## 🎉 Success Criteria

All tests passed when:
- ✅ Can create CDL links from bookings
- ✅ Can manage themes, cakes, decorations (CRUD)
- ✅ Customer can complete wizard flow
- ✅ Points calculate correctly
- ✅ Submissions appear in orders dashboard
- ✅ Can mark payments as completed
- ✅ Filters and search work
- ✅ Mobile responsive (test on phone)
- ✅ No console errors
- ✅ Database records created correctly

---

## 📱 Mobile Testing

Test the public CDL wizard on mobile:
1. Generate CDL link
2. Open on mobile device
3. Complete all 5 steps
4. Verify:
   - UI is responsive
   - Touch interactions work
   - Progress bar visible
   - Buttons are tapable
   - Forms are easy to fill

---

**Ready to test! Start with Scenario 1 and work through each scenario.**

**Good luck! 🚀**
