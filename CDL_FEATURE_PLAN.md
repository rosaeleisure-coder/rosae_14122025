# CDL (Custom Dynamic Link) Feature - Implementation Plan

## 📋 Overview
**UPDATED REQUIREMENTS** - Based on your latest specifications for the CDL (Custom Dynamic Link) feature with Points/Credits system and Decorations Management.

---

## 🎯 Updated Requirements Understanding

### Current System Analysis:
1. **Booking System**: Theatre bookings with customers, time slots, payments (cash/UPI)
2. **Payment Tracking**: Cash, UPI, snacks amounts tracked separately
3. **No Payment Gateway**: Currently manual payment tracking only (no Razorpay/Stripe integration found)
4. **Database**: SQLite with Drizzle ORM
5. **Authentication**: Session-based auth for staff
6. **Review System**: Existing review link system (`reviewFlag` in bookings)

### ✨ Your NEW CDL Requirements (UPDATED):

#### **1. CDL Button in Bookings Page (Actions Column)**
- Each booking row has a **"CDL"** button in the actions column
- On click → Open modal to assign **Points (Complementary Credits)**:
  - **Cake Points** (₹ amount)
  - **Theme Points** (₹ amount)  
  - **Decoration Points** (₹ amount)
- Points = Free credit/rupees given to customer from your side
- Generate unique CDL link for that booking
- Link is trackable by booking ID

#### **2. Unique CDL Links**
- **Each customer gets ONE unique link** per booking
- Link format: `/cdl/:token` (token maps to booking ID)
- Link is **permanent and trackable** by booking ID
- Customer uses points as discount when selecting items

#### **3. NEW "Decorations Management" Page** (Main Feature!)
This is a comprehensive admin/employee page with multiple sections:

**A. Master Data Management (CRUD):**
- **Cakes Section:**
  - Add/Edit/Delete cakes
  - Upload cake images (multiple per cake)
  - Set cake name, description, price
  - Mark as active/inactive
  
- **Themes Section:**
  - Add/Edit/Delete themes
  - Upload theme image
  - Set theme name, description, price
  - Mark as active/inactive
  
- **Decorations Section:**
  - Add/Edit/Delete decoration varieties
  - Upload decoration images
  - Set decoration name, description, price
  - Category-wise organization
  - Mark as active/inactive

**B. Customer Selections Dashboard:**
- Show **all customers who have used CDL links**
- Display columns:
  - Booking ID
  - Customer Name & Phone
  - Booking Date
  - What they chose (Theme, Cakes, Decorations)
  - Points Used
  - Total Amount
  - Amount Paid
  - Payment Status (Pending / Completed)
  - Submission Date
  
**C. Filtering & Search:**
- Filter by Payment Status (All / Pending / Completed)
- Filter by Date Range
- Filter by Booking ID
- Search by Customer Name/Phone
- Export to Excel/CSV

**D. Payment Tracking:**
- Mark payment as completed manually
- View payment breakdown
- Track pending payments
- Send payment reminder (optional)

#### **4. Customer Flow (Public CDL Page)**
1. Customer receives unique link: `https://rosae.com/cdl/abc123xyz`
2. Lands on CDL page → sees booking summary + available points
3. Multi-step wizard:
   - **Step 1**: Choose Theme (use Theme Points if available)
   - **Step 2**: Choose Cakes (use Cake Points if available, can buy more)
   - **Step 3**: Choose Decorations (use Decoration Points if available)
   - **Step 4**: Review & Payment Summary
     - Shows: Points Used, Amount to Pay
     - If balance > 0 → Payment gateway
     - If balance = 0 → Free submission
   - **Step 5**: Payment (if needed) or Confirmation
4. After completion → Staff sees in Decorations Management page

---

## 🏗️ Proposed Architecture

### **Phase 1: Database Schema** ✅
**New Tables to Create:**

#### 1. `cdl_links` (Main CDL records)
```sql
- id (UUID primary key)
- token (unique 32-char random string) - for URL
- booking_id (FK to bookings) - UNIQUE constraint (one link per booking)
- created_by (FK to users - staff who created)

- cake_points (decimal) - Complementary rupees for cakes
- theme_points (decimal) - Complementary rupees for theme
- decoration_points (decimal) - Complementary rupees for decorations
- total_points (decimal) - Sum of all points

- status (active | completed | cancelled)
- created_at
- updated_at
```

#### 2. `cdl_submissions` (Customer submissions)
```sql
- id (UUID)
- cdl_link_id (FK to cdl_links)
- booking_id (FK to bookings)
- customer_phone (normalized)
- customer_name

- selected_theme_id (FK to cdl_themes) - nullable
- selected_theme_price (decimal)
- theme_points_used (decimal)

- selected_cakes (JSON array) - stores:
  [{
    cdl_cake_id: "uuid",
    name: "Chocolate Truffle",
    price: 800,
    qty: 1,
    images: ["url1", "url2"]
  }]
- cakes_subtotal (decimal)
- cake_points_used (decimal)

- selected_decorations (JSON array) - stores:
  [{
    cdl_decoration_id: "uuid",
    name: "Balloons",
    price: 200,
    qty: 2
  }]
- decorations_subtotal (decimal)
- decoration_points_used (decimal)

- custom_requests (text) - Customer's special requests
- custom_images (JSON array) - ["url1", "url2"]

- total_points_used (decimal)
- subtotal_amount (decimal) - Before points
- final_amount_to_pay (decimal) - After points deduction

- payment_status (pending | completed | failed | free)
- payment_id (from gateway) - nullable
- payment_method (online | cash | upi) - nullable
- payment_completed_at (timestamp) - nullable

- submitted_at (timestamp)
- created_at
- updated_at
```

#### 3. `cdl_themes` (Theme templates - Master Data)
```sql
- id (UUID)
- name (romantic, birthday, anniversary, surprise, etc.)
- description (text)
- image_url (single image)
- price (decimal)
- is_active (boolean) - Show in customer selection or not
- created_by (FK to users)
- created_at
- updated_at
```

#### 4. `cdl_cakes` (Cake templates - Master Data)
```sql
- id (UUID)
- name (Chocolate Truffle, Black Forest, etc.)
- description (text)
- images (JSON array) - ["url1", "url2", "url3"] - Multiple images
- price (decimal)
- is_active (boolean)
- created_by (FK to users)
- created_at
- updated_at
```

#### 5. `cdl_decorations` (Decorations varieties - Master Data)
```sql
- id (UUID)
- name (Balloons, LED Lights, Flowers, etc.)
- category (balloons | lights | flowers | props | other)
- description (text)
- images (JSON array) - ["url1", "url2"]
- price (decimal)
- is_active (boolean)
- created_by (FK to users)
- created_at
- updated_at
```

#### 6. `cdl_images` (Image uploads storage - Optional)
```sql
- id (UUID)
- entity_type (theme | cake | decoration | submission)
- entity_id (UUID)
- image_url (text)
- image_order (integer) - For sorting
- uploaded_by (FK to users)
- created_at
```

#### 7. `cdl_coupons` (Discount Coupons)
```sql
- id (UUID)
- code (unique) - e.g., "SUMMER20"
- discount_type (percentage | fixed)
- discount_value (decimal)
- min_order_amount (decimal) - nullable
- max_discount (decimal) - nullable (for percentage type)
- valid_from (date)
- valid_until (date)
- usage_limit (integer) - null = unlimited
- used_count (integer) - default 0
- is_active (boolean)
- created_by (FK to users)
- created_at
- updated_at
```

#### 8. `cdl_coupon_usage` (Track coupon usage)
```sql
- id (UUID)
- coupon_id (FK to cdl_coupons)
- submission_id (FK to cdl_submissions)
- booking_id (FK to bookings)
- discount_applied (decimal)
- used_at (timestamp)
```

#### 9. `cdl_testimonials` (Customer Reviews)
```sql
- id (UUID)
- submission_id (FK to cdl_submissions)
- booking_id (FK to bookings)
- customer_name (text)
- customer_phone (text)
- rating (integer 1-5)
- review_text (text)
- theme_rating (integer 1-5) - nullable
- cake_rating (integer 1-5) - nullable
- decoration_rating (integer 1-5) - nullable
- images (JSON array) - Customer uploaded photos
- is_approved (boolean) - Admin moderation
- is_featured (boolean) - Show on homepage
- created_at
- approved_at
- approved_by (FK to users)
```

#### 10. `cdl_gallery` (Inspiration Gallery)
```sql
- id (UUID)
- title (text)
- description (text)
- theme_id (FK to cdl_themes) - nullable
- images (JSON array) - Multiple setup photos
- tags (JSON array) - ["romantic", "birthday", "luxury"]
- is_featured (boolean)
- view_count (integer) - Track popularity
- created_by (FK to users)
- created_at
- updated_at
```

#### 11. Update `bookings` table
```sql
ALTER TABLE bookings ADD COLUMN:
- cdl_link_id (FK to cdl_links) - nullable
- cdl_completed (boolean) - true if customer completed CDL  
- cdl_submission_id (FK to cdl_submissions) - nullable
```

---

### **Phase 2: Backend API Endpoints** 🔌

#### **A. CDL Links Management (Staff):**
```
POST   /api/cdl/links/create              - Create CDL link with points
       Body: { bookingId, cakePoints, themePoints, decorationPoints }
       
GET    /api/cdl/links/booking/:bookingId  - Get CDL link for specific booking
DELETE /api/cdl/links/:linkId             - Cancel CDL link

GET    /api/cdl/submissions                - Get all submissions (with filters)
       Query: ?status=pending&bookingId=xxx&startDate=xxx&endDate=xxx
       
GET    /api/cdl/submissions/:id            - Get single submission details
PATCH  /api/cdl/submissions/:id/payment    - Mark payment as completed
       Body: { paymentStatus: 'completed', paymentMethod: 'cash' }
```

#### **B. Master Data Management (Staff - Decorations Page):**
```
# Themes
GET    /api/cdl/themes                     - List all themes
POST   /api/cdl/themes                     - Create new theme
       Body: { name, description, price, imageUrl }
PATCH  /api/cdl/themes/:id                 - Update theme
DELETE /api/cdl/themes/:id                 - Delete/deactivate theme

# Cakes
GET    /api/cdl/cakes                      - List all cakes
POST   /api/cdl/cakes                      - Create new cake
       Body: { name, description, price, images: [] }
PATCH  /api/cdl/cakes/:id                  - Update cake
DELETE /api/cdl/cakes/:id                  - Delete/deactivate cake

# Decorations
GET    /api/cdl/decorations                - List all decorations
POST   /api/cdl/decorations                - Create new decoration
       Body: { name, category, description, price, images: [] }
PATCH  /api/cdl/decorations/:id            - Update decoration
DELETE /api/cdl/decorations/:id            - Delete/deactivate decoration

# Image Upload
POST   /api/cdl/upload                     - Upload image (multipart/form-data)
       Returns: { imageUrl }
```

#### **C. Public Customer Endpoints (No auth):**
```
GET    /api/cdl/public/:token              - Load CDL data
       Returns: {
         booking: { id, date, time, theatre },
         points: { cake, theme, decoration, total },
         themes: [...],
         cakes: [...],
         decorations: [...]
       }

POST   /api/cdl/public/:token/submit       - Submit customer selections
       Body: {
         customerName, customerPhone,
         selectedThemeId, selectedCakes: [...], selectedDecorations: [...],
         customRequests, customImages: [...]
       }
       Returns: { submissionId, amountToPay, paymentOrderId }

POST   /api/cdl/public/:token/payment      - Create payment order
GET    /api/cdl/public/payment/callback    - Payment gateway webhook
```

---

### **Phase 3: Frontend UI** 🎨

#### **A. Bookings Page - CDL Button in Actions Column**

**1. Bookings Table Enhancement:**
```
┌──────────────────────────────────────────────────────────────────┐
│  Bookings                                          [+ New Booking]│
├──────────────────────────────────────────────────────────────────┤
│ Date      │ Customer  │ Theatre │ Amount │ Status │ Actions      │
├──────────────────────────────────────────────────────────────────┤
│ Oct 8     │ John Doe  │ Hall 1  │ ₹2500  │ FP     │ 👁 ✏️ [CDL] │
│ Oct 9     │ Sarah     │ Hall 2  │ ₹3000  │ PP     │ 👁 ✏️ [CDL✓]│
│ Oct 10    │ Mike      │ Hall 1  │ ₹1800  │ FP     │ 👁 ✏️ [CDL] │
└──────────────────────────────────────────────────────────────────┘

Button States:
- [CDL]  → Not created yet (show modal on click)
- [CDL✓] → CDL created and customer submitted
- [CDL↗] → CDL created but pending (shows link on click)
```

**2. CDL Points Assignment Modal:**
```
┌─────────────────────────────────────────────────────┐
│   🎁 Assign Complementary Points                    │
│   Booking: #ABC123 - John Doe - Oct 8, 2025        │
├─────────────────────────────────────────────────────┤
│                                                     │
│   Complementary Credits (Points = ₹ Rupees)         │
│                                                     │
│   🎂 Cake Points:                                   │
│   ┌─────────────┐                                   │
│   │ ₹ [800___]  │  (Customer can use for cakes)     │
│   └─────────────┘                                   │
│                                                     │
│   🎭 Theme Points:                                  │
│   ┌─────────────┐                                   │
│   │ ₹ [500___]  │  (Customer can use for theme)     │
│   └─────────────┘                                   │
│                                                     │
│   🎨 Decoration Points:                             │
│   ┌─────────────┐                                   │
│   │ ₹ [300___]  │  (Customer can use for decor)     │
│   └─────────────┘                                   │
│                                                     │
│   ─────────────────────────────────────────────     │
│   Total Points: ₹1,600                              │
│   ─────────────────────────────────────────────     │
│                                                     │
│   [Cancel]              [Generate Link]            │
└─────────────────────────────────────────────────────┘

After creation:
┌─────────────────────────────────────────────────────┐
│   ✅ CDL Link Created Successfully!                 │
│                                                     │
│   Share this link with customer:                    │
│   ┌───────────────────────────────────────────┐     │
│   │ https://rosae.com/cdl/a1b2c3d4e5f6       │     │
│   │                                   [📋Copy]│     │
│   └───────────────────────────────────────────┘     │
│                                                     │
│   Customer credits:                                 │
│   • Cake Points: ₹800                               │
│   • Theme Points: ₹500                              │
│   • Decoration Points: ₹300                         │
│                                                     │
│   [Send via WhatsApp]  [Preview]  [Close]           │
└─────────────────────────────────────────────────────┘
```

---

#### **B. NEW "Decorations Management" Page** (Main Admin Feature!)

**Route:** `/decorations` (in main navigation)

This is a **comprehensive management page** with 4 main tabs:

**📋 Tab 1: Customer Orders & Submissions**
```
┌──────────────────────────────────────────────────────────────────────────┐
│  Decorations Management                                    [+ Add Theme] │
│                                                                          │
│  Tabs: [Customer Orders] [Themes] [Cakes] [Decorations]                 │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  Filters:                                                                │
│  Payment: [All ▼] Date: [2025-10-01 to 2025-10-31] Search: [_______] 🔍│
│  [Export CSV]                                                            │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │Booking│Customer    │Date    │Theme    │Cakes │Decor│Points│Amount││ │
│  │  ID   │            │        │Selected │      │     │Used  │Paid ││ │
│  ├────────────────────────────────────────────────────────────────────┤ │
│  │ABC123 │John Doe    │Oct 8   │Romantic │2     │3    │₹1200 │₹800 ││ │
│  │       │9876543210  │        │(₹500)   │      │     │      │     ││ │
│  │       │[View Details] [Mark as Paid] [Download Invoice]    Pending││ │
│  ├────────────────────────────────────────────────────────────────────┤ │
│  │DEF456 │Sarah K     │Oct 9   │Birthday │1     │2    │₹900  │₹0   ││ │
│  │       │9988776655  │        │(₹400)   │      │     │      │     ││ │
│  │       │[View Details]                                   ✅ Paid   ││ │
│  ├────────────────────────────────────────────────────────────────────┤ │
│  │GHI789 │Mike R      │Oct 10  │Annivers │3     │4    │₹1500 │₹1200││ │
│  │       │8877665544  │        │(₹600)   │      │     │      │     ││ │
│  │       │[View Details] [Mark as Paid]                    Pending  ││ │
│  └────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  Showing 3 of 25 results          [< Prev]  Page 1 of 3  [Next >]       │
└──────────────────────────────────────────────────────────────────────────┘

"View Details" Modal shows:
┌─────────────────────────────────────────────────────┐
│   Order Details - #ABC123                           │
├─────────────────────────────────────────────────────┤
│   Customer: John Doe (9876543210)                   │
│   Booking Date: Oct 8, 2025 • Theatre: Hall 1       │
│                                                     │
│   Theme Selected: Romantic (₹500)                   │
│   Theme Points Used: ₹500 → Paid: ₹0               │
│                                                     │
│   Cakes Selected:                                   │
│   1. Chocolate Truffle (₹800) x1                    │
│   2. Black Forest (₹900) x1                         │
│   Cake Points Used: ₹800 → Paid: ₹900              │
│                                                     │
│   Decorations Selected:                             │
│   1. LED Lights (₹500) x1                           │
│   2. Balloons (₹200) x2                             │
│   3. Flowers (₹300) x1                              │
│   Decoration Points Used: ₹300 → Paid: ₹900        │
│                                                     │
│   Custom Requests:                                  │
│   "Please arrange extra flowers near entrance"      │
│                                                     │
│   ─────────────────────────────────────────────     │
│   Subtotal: ₹3,400                                  │
│   Points Used: -₹1,600                              │
│   Amount to Pay: ₹1,800                             │
│   Payment Status: Pending                           │
│   ─────────────────────────────────────────────     │
│                                                     │
│   [Mark as Paid]  [Download Invoice]  [Close]      │
└─────────────────────────────────────────────────────┘
```

**🎭 Tab 2: Themes Management**
```
┌──────────────────────────────────────────────────────────────────┐
│  Themes Management                           [+ Add New Theme]   │
├──────────────────────────────────────────────────────────────────┤
│  Search: [___________] 🔍    Filter: [Active ▼]                  │
│                                                                  │
│  ┌──────────┬──────────┬──────────┬──────────┬──────────┐       │
│  │ Image    │ Name     │ Price    │ Status   │ Actions  │       │
│  ├──────────┼──────────┼──────────┼──────────┼──────────┤       │
│  │ [🌹 IMG] │ Romantic │ ₹500     │ 🟢 Active│ ✏️ 🗑️   │       │
│  │          │ "Perfect │          │          │          │       │
│  │          │ for..."  │          │          │          │       │
│  ├──────────┼──────────┼──────────┼──────────┼──────────┤       │
│  │ [🎂 IMG] │ Birthday │ ₹400     │ 🟢 Active│ ✏️ 🗑️   │       │
│  ├──────────┼──────────┼──────────┼──────────┼──────────┤       │
│  │ [💍 IMG] │Annivers. │ ₹600     │ 🔴 Inact │ ✏️ 🗑️   │       │
│  └──────────┴──────────┴──────────┴──────────┴──────────┘       │
└──────────────────────────────────────────────────────────────────┘

Add/Edit Theme Modal:
┌─────────────────────────────────────────┐
│   Add New Theme                         │
├─────────────────────────────────────────┤
│   Name:                                 │
│   [Romantic_________________]            │
│                                         │
│   Description:                          │
│   [Perfect for romantic dates...]       │
│   [____________________________]        │
│                                         │
│   Price (₹):                            │
│   [500_____]                            │
│                                         │
│   Upload Image:                         │
│   [Choose File] romantic.jpg            │
│   [Preview: 🌹 IMG]                     │
│                                         │
│   Status: ☑ Active                      │
│                                         │
│   [Cancel]           [Save Theme]       │
└─────────────────────────────────────────┘
```

**🎂 Tab 3: Cakes Management**
```
┌──────────────────────────────────────────────────────────────────┐
│  Cakes Management                            [+ Add New Cake]    │
├──────────────────────────────────────────────────────────────────┤
│  Search: [___________] 🔍    Filter: [Active ▼]                  │
│                                                                  │
│  ┌──────────┬──────────┬──────────┬──────────┬──────────┐       │
│  │ Images   │ Name     │ Price    │ Status   │ Actions  │       │
│  ├──────────┼──────────┼──────────┼──────────┼──────────┤       │
│  │ [🍰🍰🍰] │ Chocolat │ ₹800     │ 🟢 Active│ ✏️ 🗑️   │       │
│  │ 3 photos │ Truffle  │          │          │          │       │
│  ├──────────┼──────────┼──────────┼──────────┼──────────┤       │
│  │ [🎂🎂]   │ Black    │ ₹900     │ 🟢 Active│ ✏️ 🗑️   │       │
│  │ 2 photos │ Forest   │          │          │          │       │
│  └──────────┴──────────┴──────────┴──────────┴──────────┘       │
└──────────────────────────────────────────────────────────────────┘

Add/Edit Cake Modal:
┌─────────────────────────────────────────┐
│   Add New Cake                          │
├─────────────────────────────────────────┤
│   Name:                                 │
│   [Chocolate Truffle_______]            │
│                                         │
│   Description:                          │
│   [Rich chocolate cake with...]         │
│   [____________________________]        │
│                                         │
│   Price (₹):                            │
│   [800_____]                            │
│                                         │
│   Upload Images (multiple):             │
│   [Choose Files] 3 files selected       │
│   ┌────┬────┬────┐                      │
│   │IMG1│IMG2│IMG3│  [+ Add More]        │
│   └────┴────┴────┘                      │
│                                         │
│   Status: ☑ Active                      │
│                                         │
│   [Cancel]           [Save Cake]        │
└─────────────────────────────────────────┘
```

**🎨 Tab 4: Decorations Management**
```
┌──────────────────────────────────────────────────────────────────┐
│  Decorations Management                  [+ Add New Decoration]  │
├──────────────────────────────────────────────────────────────────┤
│  Search: [___________] 🔍    Category: [All ▼]  Status: [All ▼]  │
│                                                                  │
│  ┌──────────┬──────────┬──────────┬──────────┬──────────┐       │
│  │ Images   │ Name     │ Category │ Price    │ Actions  │       │
│  ├──────────┼──────────┼──────────┼──────────┼──────────┤       │
│  │ [🎈🎈]   │ Balloons │ Balloons │ ₹200     │ ✏️ 🗑️   │       │
│  ├──────────┼──────────┼──────────┼──────────┼──────────┤       │
│  │ [💡💡]   │ LED      │ Lights   │ ₹500     │ ✏️ 🗑️   │       │
│  │          │ Lights   │          │          │          │       │
│  ├──────────┼──────────┼──────────┼──────────┼──────────┤       │
│  │ [🌸🌸]   │ Flowers  │ Flowers  │ ₹300     │ ✏️ 🗑️   │       │
│  └──────────┴──────────┴──────────┴──────────┴──────────┘       │
└──────────────────────────────────────────────────────────────────┘
```

---

#### **C. Public Customer Interface**

**Route:** `/cdl/:token`

**Multi-Step Wizard Flow:**

```
Step 1: Theme Selection
┌─────────────────────────────────────────┐
│  🎭 Choose Your Theme                   │
│                                         │
│  Booking Summary:                       │
│  📅 Oct 8, 2025 • 7:00 PM • Theatre 1   │
│                                         │
│  ┌──────┐  ┌──────┐  ┌──────┐          │
│  │ 🌹   │  │ 🎂   │  │ 🎊   │          │
│  │Romant│  │Birth │  │Anniv │          │
│  │₹500  │  │₹400  │  │₹600  │          │
│  └──────┘  └──────┘  └──────┘          │
│                                         │
│  Special Person Name (optional):        │
│  [________________]                     │
│                                         │
│           [Continue →]                  │
└─────────────────────────────────────────┘

Step 2: Cake Selection
┌─────────────────────────────────────────┐
│  🎂 Cake Customization                  │
│                                         │
│  Cake 1:                                │
│  ○ Choose Template  ● Custom            │
│                                         │
│  Name: [Chocolate Truffle____]          │
│  Upload Images: [Browse]                │
│  Price: ₹[800]  Qty: [1]                │
│  💚 FREE (within limit)                 │
│                                         │
│  [+ Add Another Cake]                   │
│                                         │
│  [← Back]         [Continue →]          │
└─────────────────────────────────────────┘

Step 3: Decorations & Extras
┌─────────────────────────────────────────┐
│  🎨 Decorations & Extras                │
│                                         │
│  Decorations:                           │
│  ☑ Balloons (₹200) - FREE              │
│  ☐ LED Lights (₹500)                    │
│  ☑ Flowers (₹300)                       │
│                                         │
│  Custom Requests:                       │
│  [____________________________]         │
│  [____________________________]         │
│                                         │
│  Upload Custom Images:                  │
│  [Browse Files]                         │
│                                         │
│  [← Back]         [Continue →]          │
└─────────────────────────────────────────┘

Step 4: Coupon & Summary
┌─────────────────────────────────────────┐
│  💳 Review & Payment                    │
│                                         │
│  Have a coupon?                         │
│  [ROSAE50____]  [Apply]                 │
│  ✅ -₹100 discount applied!             │
│                                         │
│  ─────────────────────────────          │
│  Theme            ₹500                  │
│  Cake (1 Free)    ₹0                    │
│  Cake (Extra)     ₹800                  │
│  Balloons (Free)  ₹0                    │
│  LED Lights       ₹500                  │
│  Flowers          ₹300                  │
│  ─────────────────────────────          │
│  Subtotal         ₹2,100                │
│  Discount         -₹100                 │
│  ─────────────────────────────          │
│  Total            ₹2,000                │
│  ─────────────────────────────          │
│                                         │
│  Your Details:                          │
│  Phone: [9876543210____]                │
│  Name:  [John Doe_______]               │
│                                         │
│  [← Back]    [Pay Now ₹2,000]           │
└─────────────────────────────────────────┘

Step 5: Payment (if total > 0)
┌─────────────────────────────────────────┐
│  🔐 Redirecting to payment...           │
│                                         │
│  [Razorpay/Phonepe Payment Gateway]     │
│                                         │
│  After payment: Success page ✅          │
└─────────────────────────────────────────┘

If total = ₹0 (all free):
┌─────────────────────────────────────────┐
│  ✅ Submission Successful!              │
│                                         │
│  Your preferences have been saved.      │
│  See you on Oct 8, 2025!                │
│                                         │
│  Order ID: #CDL-12345                   │
└─────────────────────────────────────────┘
```

---

### **Phase 4: Payment Gateway Integration** 💳

**Recommendation:** Use **Razorpay** or **Phonepe** (popular in India)

**Integration Steps:**
1. Add payment gateway SDK to backend
2. Create payment order when customer clicks "Pay Now"
3. Return payment URL/order ID to frontend
4. Redirect customer to payment page
5. Handle webhook callback for success/failure
6. Update `cdl_submissions` payment status
7. Update parent `bookings` table with submission ID

**Environment Variables Needed:**
```
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
```

---

### **Phase 5: Business Logic & Validations** ✅

#### **CDL Creation Validations:**
- Booking must exist and not be cancelled
- Booking date must be in the future
- Only one active CDL per booking (unless previous expired/used)
- Expiry date must be before booking date

#### **Customer Submission Validations:**
- Token must be valid and active
- Token not expired
- If single-use, check not already submitted
- Phone number required
- Free limits enforced correctly
- Coupon validation (if provided)
- Total calculation matches server-side calculation

#### **Post-Submission Actions:**
1. Mark CDL link as 'used' (if single_use)
2. Create `cdl_submissions` record
3. Update parent booking:
   - Set `cdl_completed = true`
   - Set `cdl_submission_id`
   - Add note: "Customer customized via CDL - Order #CDL-12345"
4. Emit `bookings:changed` event for dashboard refresh
5. Send confirmation to staff (optional notification)

---

## 🚀 WHAT I WILL BUILD - UPDATED REQUIREMENTS

Based on your updated requirements, here's the comprehensive feature set I'll implement:

### **🎯 Core Features (Must Have):**

#### **1. Database Layer (7 New Tables)**
- ✅ `cdl_links` - Store CDL links with points allocation
- ✅ `cdl_submissions` - Track customer selections & payments
- ✅ `cdl_themes` - Theme master data with images & prices
- ✅ `cdl_cakes` - Cake master data with multiple images
- ✅ `cdl_decorations` - Decoration varieties with categories
- ✅ `cdl_images` - Centralized image storage (optional)
- ✅ Update `bookings` table with CDL fields

#### **2. Bookings Page - CDL Integration**
- ✅ Add "CDL" button in Actions column of each booking row
- ✅ Button states: [CDL], [CDL✓], [CDL↗] for different statuses
- ✅ **Points Assignment Modal:**
  - Input fields for Cake Points, Theme Points, Decoration Points
  - Auto-calculate total points
  - Generate unique token/link
  - Copy link to clipboard functionality
  - Optional WhatsApp share button
  - Show existing link if already created

#### **3. NEW "Decorations Management" Page** (Main Feature!)
This is a **complete management dashboard** with 4 tabs:

**Tab 1: Customer Orders Dashboard**
- ✅ Table showing all CDL submissions
- ✅ Columns: Booking ID, Customer, Date, Theme, Cakes Count, Decorations Count, Points Used, Amount Paid, Payment Status
- ✅ **Filters:**
  - Payment Status (All / Pending / Completed)
  - Date Range picker
  - Booking ID search
  - Customer Name/Phone search
- ✅ **Actions per row:**
  - View Details (popup modal with full breakdown)
  - Mark as Paid button (for pending payments)
  - Download Invoice (PDF/CSV)
- ✅ **Export to Excel/CSV** button for filtered results
- ✅ Pagination (20 items per page)
- ✅ Professional UI with modern design

**Tab 2: Themes Management (CRUD)**
- ✅ List all themes in table/grid view
- ✅ Add new theme with image upload
- ✅ Edit existing theme (name, description, price, image)
- ✅ Delete/deactivate theme
- ✅ Active/Inactive toggle
- ✅ Search & filter functionality
- ✅ Image preview in table

**Tab 3: Cakes Management (CRUD)**
- ✅ List all cakes with multiple image support
- ✅ Add new cake with name, description, price
- ✅ Upload multiple images per cake (gallery)
- ✅ Edit existing cake details
- ✅ Delete/deactivate cake
- ✅ Active/Inactive toggle
- ✅ Search & filter functionality
- ✅ Image thumbnails in table

**Tab 4: Decorations Management (CRUD)**
- ✅ List all decoration items
- ✅ Category-wise organization (Balloons, Lights, Flowers, Props, Other)
- ✅ Add new decoration with images
- ✅ Edit existing decorations
- ✅ Delete/deactivate decorations
- ✅ Category filter dropdown
- ✅ Search functionality

#### **4. Public Customer CDL Page**
- ✅ **Landing Page:** `/cdl/:token`
- ✅ **Multi-step Wizard (5 steps):**
  1. **Theme Selection:**
     - Grid/card layout of available themes
     - Show theme image, name, price
     - Show available Theme Points
     - Auto-apply points if selected
  
  2. **Cake Selection:**
     - Browse available cakes with images
     - Add multiple cakes with quantity
     - Show Cake Points available
     - Auto-apply points (oldest first or user choice)
     - Option to upload custom cake images
  
  3. **Decorations Selection:**
     - Browse decorations by category
     - Select multiple items with quantity
     - Show Decoration Points available
     - Auto-apply points
     - Custom requests text area
  
  4. **Review & Summary:**
     - Show all selections
     - Breakdown: Subtotal, Points Used, Final Amount
     - Customer details form (Name, Phone)
     - **If Final Amount = ₹0**: Direct submission (free)
     - **If Final Amount > ₹0**: Show payment button
  
  5. **Payment / Confirmation:**
     - Integrate payment gateway (Razorpay/PhonePe)
     - On success: Show confirmation & order ID
     - Update submission status to "completed"

#### **5. Backend API Endpoints (25+ Routes)**
- ✅ CDL Links CRUD (create, get, delete)
- ✅ Submissions management (list, get, update payment status)
- ✅ Themes CRUD (list, create, update, delete)
- ✅ Cakes CRUD (list, create, update, delete)
- ✅ Decorations CRUD (list, create, update, delete)
- ✅ Image upload endpoint (multipart/form-data)
- ✅ Public CDL data endpoint (load by token)
- ✅ Public submission endpoint
- ✅ Payment gateway integration endpoints

#### **6. Business Logic & Features**
- ✅ **Points System:**
  - Separate tracking for Cake, Theme, Decoration points
  - Auto-deduction when customer selects items
  - Points can only be used for designated category
  - If item costs ₹800 and points = ₹500, customer pays ₹300
  
- ✅ **Unique Links:**
  - One CDL link per booking (unique constraint)
  - Token-based access (32-char random string)
  - Token never expires (permanent link)
  
- ✅ **Payment Tracking:**
  - Manual "Mark as Paid" option in admin
  - Automatic payment status update via gateway webhook
  - Payment method tracking (Online/Cash/UPI)
  
- ✅ **Data Integrity:**
  - Booking updates when CDL is created
  - Booking updates when customer submits
  - Activity logging for CDL operations
  - Emit events for dashboard refresh

#### **7. Additional Features (Professional Touch)**
- ✅ **Image Handling:**
  - Multiple image upload support
  - Image preview before upload
  - Image compression/optimization
  - Secure file storage in `/uploads/cdl/` folder
  
- ✅ **Export & Reports:**
  - Export customer orders to CSV/Excel
  - Invoice generation (PDF) - Optional
  - Payment status reports
  
- ✅ **UI/UX Enhancements:**
  - Loading states & skeleton screens
  - Error handling with user-friendly messages
  - Success animations
  - Mobile-responsive design
  - Modern glassmorphism/neumorphism design
  - Smooth transitions & animations
  
- ✅ **Security:**
  - Rate limiting on public endpoints
  - Token validation
  - Image type validation (only jpg, png, webp)
  - File size limits (max 5MB per image)
  - XSS protection on user inputs

### **🔮 Additional Features (CONFIRMED - Will Build):**
✅ **Analytics Dashboard:**
- Track popular themes, cakes, decorations
- Most selected items by count
- Revenue breakdown by category
- Monthly trends

✅ **Discount Coupons System:**
- Create coupon codes (SUMMER20, BIRTHDAY50, etc.)
- Set discount type (percentage or fixed amount)
- Set validity period
- Usage limits (single-use or multiple)
- Apply at checkout in public CDL page

✅ **Image Galleries for Inspiration:**
- Gallery page showing previous setups
- Filter by theme/category
- Customer can browse before selecting
- Helps customers visualize options

✅ **Testimonial System:**
- Customers can leave reviews after event
- Star ratings for themes/cakes/decorations
- Display on public CDL page
- Moderation by admin

✅ **UPI Payment Page (No Gateway Needed):**
- Show all UPI platforms (GPay, PhonePe, Paytm, BHIM, etc.)
- Generate UPI deep links with payment details
- Click → Redirect to UPI app with pre-filled amount
- Customer completes payment in their app
- Manual verification by staff
- Optional: Auto-detect payment via UPI ID callback

---

## 🔧 Tech Stack

**Backend:**
- Express.js (existing)
- SQLite + Drizzle ORM (existing)
- Razorpay SDK (new)
- Multer for image uploads (new)

**Frontend:**
- React + TypeScript (existing)
- TanStack Query (existing)
- Shadcn UI components (existing)
- React Hook Form (existing)
- New: Multi-step form wizard component

**File Storage:**
- Local uploads to `/uploads/cdl/` folder
- OR Cloud storage (Cloudinary/AWS S3) for production

---

## 📊 Database Diagram (Simplified)

```
bookings (existing)
  └─ cdl_created, cdl_completed, cdl_submission_id

cdl_links
  ├─ booking_id → bookings.id
  └─ config_meta (JSON)

cdl_submissions
  ├─ cdl_link_id → cdl_links.id
  ├─ booking_id → bookings.id
  └─ selections (JSON)

cdl_themes (master)
cdl_extras (master)
cdl_coupons (master)
```

---

## ⚡ Quick Wins & Optimizations

1. **Token Generation:** Use `crypto.randomBytes(16).toString('hex')` for unique tokens
2. **Image Upload:** Resize images to 800x800px max for performance
3. **Caching:** Cache theme/extras lists on client side
4. **Validation:** Zod schemas for all API payloads
5. **Security:** Rate limiting on public endpoints
6. **UX:** Progress indicator in wizard, autosave selections to localStorage

---

## ❓ QUESTIONS FOR YOU (Please Answer)

### **Critical Decisions Needed:**

1. **Payment Gateway:**
   - Do you have Razorpay/PhonePe account? (Yes/No)
   - OR should I build for manual payment tracking only initially? (Simpler, faster)
   - Recommended: Start without gateway, add later

2. **Image Storage:**
   - Local server `/uploads/cdl/` folder? (Simpler)
   - OR Cloud storage like Cloudinary/AWS S3? (Production-ready)
   - Recommended: Local for MVP, cloud for production

3. **Sample Data:**
   - Should I create sample themes/cakes/decorations for demo? (Yes/No)
   - OR will you provide your existing list?
   - If sample: How many of each? (Suggest: 5 themes, 10 cakes, 15 decorations)

4. **Invoice Generation:**
   - Do you need PDF invoice download feature? (Yes/No/Later)
   - Recommended: Skip for MVP, add later if needed

5. **Multiple Submissions:**
   - Can customer submit CDL multiple times (overwrite previous)?
   - OR only one submission allowed per link?
   - Recommended: Allow one submission only

6. **Points Expiry:**
   - Do points expire? (No = simpler)
   - OR expire on booking date?
   - Recommended: No expiry

7. **Navigation:**
   - Add "Decorations" to main sidebar navigation?
   - OR under a dropdown menu?
   - Recommended: Main sidebar (high visibility)

### **My Recommendations for FASTEST Development:**

**Phase 1 (Week 1-2): Core Database + Basic UI**
1. Create all 7 database tables + migrations
2. CDL button in Bookings page with points modal
3. Basic Decorations page (Tab 1: Orders only)
4. Backend APIs for CDL links & submissions

**Phase 2 (Week 3): Master Data Management**
1. Decorations page - Tab 2, 3, 4 (Themes, Cakes, Decorations CRUD)
2. Image upload functionality
3. Search & filter features

**Phase 3 (Week 4): Customer Public Page**
1. Public CDL wizard (5 steps)
2. Points calculation logic
3. Submission flow

**Phase 4 (Week 5): Polish & Integration**
1. Payment gateway OR manual payment tracking
2. Export to CSV/Excel
3. Mobile responsiveness
4. Testing & bug fixes

**Total Timeline: 4-5 weeks for complete feature**

OR

**Super Fast MVP (1-2 weeks):**
- Database + CDL button + Basic decorations orders page + Simple public wizard
- Skip: Payment gateway, advanced filters, image optimization, PDF invoices
- Deliver working prototype, add features iteratively

### **Which approach do you prefer?**
- [ ] Full Feature (4-5 weeks)
- [ ] Fast MVP (1-2 weeks) then iterate

---

## 🚀 Next Steps (Your Decision)

**Option A: Build MVP in phases** (Recommended)
1. Database schema + migrations
2. Backend APIs + validation
3. Staff UI (CDL creation)
4. Public UI (customer wizard)
5. Payment integration
6. Testing & refinement

**Option B: Build specific component first**
- Start with public wizard UI only (dummy data)
- Start with staff CDL creation only
- Start with database + backend APIs only

**Which approach do you prefer?** 

Let me know what you think and what I should add or modify! 🎉
