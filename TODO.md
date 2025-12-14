# TODO List for User Requested Changes

## 1. Fix Bookings Edit Modal (client/src/pages/bookings.tsx)
- [x] Update snacksCash and snacksUpi onChange handlers to properly update cashAmount and upiAmount columns
- [ ] Ensure changes reflect in dashboard

## 2. Enhance Admin Settings (Others Page) (client/src/pages/admin-settings.tsx)
- [x] Add edit functionality for existing theaters, time slots, expense categories, and creators
- [x] Ensure employees can edit (already have access)

## 3. Fix Lead Info Page (client/src/pages/lead-info.tsx)
- [x] Investigate and fix why added leads don't show in frontend
- [x] Ensure proper refetch and state update after adding leads

## 4. Add Delete Option for Leave Types (client/src/pages/admin-leave.tsx)
- [x] Add delete functionality for leave types in admin leave page

## 5. Enhance Refunds Page (client/src/pages/refunds.tsx)
- [x] Add input for "person raising refund" defaulting to current user when creating refund request
- [x] Show name of person who raised request instead of booking id in pending refund requests table
- [x] Add filter options for refund requests by date range and employee

## 6. Create Reschedule Page (client/src/pages/reschedule.tsx)
- [ ] Create new page accessible to employees and admins
- [ ] Implement booking search by date or phone number
- [ ] Show booking details
- [ ] Edit timeslot using time slots from others page
- [ ] Update timeslot everywhere for that booking
- [ ] Ask for reason on reschedule submit
- [ ] Add filters for reschedules by date range and phone number
- [ ] Professional UI/UX and handle edge cases

## 7. Testing and Verification
- [ ] Test all changes for functionality
- [ ] Ensure proper access control
- [ ] Verify UI/UX is professional
