# Cash Management API Documentation

## Overview

The Cash Management system provides complete tracking, reconciliation, and reporting for all cash transactions. It uses **integer cents** for all amounts, venue timezone for date operations, and provides real-time updates via Server-Sent Events.

**Key Concepts:**
- **Cash Transaction**: Individual cash movement (collected, refund, adjustment, float, manual)
- **Handin**: Reconciliation record where employee hands in cash for a date
- **Variance**: Difference between counted and reported totals
- **Venue Timezone**: All dates use the venue's configured timezone (default: Asia/Kolkata)

---

## Authentication

All endpoints require authentication via session. Include session cookie or bearer token.

**Role-Based Access:**
- **Employee**: Can view their own transactions, create manual entries, submit handins
- **Admin/Owner**: Full access to all data, can create adjustments, approve handins, export data

---

## Endpoints

### 1. Get Cash Data

**`GET /api/cash`**

Returns cash summary and transactions for a specific date.

**Query Parameters:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `date` | string (YYYY-MM-DD) | No | Today (venue timezone) | Date to fetch cash for |
| `employeeId` | string | No | - | Filter by employee |
| `reconciled` | boolean | No | - | Filter by reconciliation status |
| `page` | number | No | 1 | Page number for pagination |
| `limit` | number | No | 50 | Results per page |

**Response:**
```json
{
  "date": "2025-01-15",
  "totals": {
    "totalCents": 150000,
    "reconciledCents": 100000,
    "unreconciledCents": 50000
  },
  "summaries": [
    {
      "employeeId": "emp-123",
      "totalCents": 75000,
      "reconciledCents": 50000,
      "unreconciledCents": 25000,
      "transactionCount": 15,
      "unreconciledCount": 5,
      "employee": {
        "id": "emp-123",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john@example.com"
      }
    }
  ],
  "transactions": [
    {
      "id": "txn-456",
      "amountCents": 10000,
      "currency": "INR",
      "transactionType": "collected",
      "employeeId": "emp-123",
      "bookingId": "booking-789",
      "paymentSource": "booking_payment",
      "note": "Cash collected from booking",
      "reconciled": false,
      "createdAt": "2025-01-15T10:30:00+05:30"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 20
  }
}
```

**Notes:**
- Employees see only their own data
- Admins see all data
- Amounts are in integer cents (10000 = ₹100.00)

---

### 2. Get Employee Cash Data

**`GET /api/cash/employee/:id`**

Get cash data for a specific employee.

**Path Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Employee user ID |

**Query Parameters:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `date` | string (YYYY-MM-DD) | No | Today | Date to fetch cash for |

**Response:**
```json
{
  "date": "2025-01-15",
  "employee": {
    "id": "emp-123",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com"
  },
  "summary": {
    "employeeId": "emp-123",
    "totalCents": 75000,
    "reconciledCents": 50000,
    "unreconciledCents": 25000,
    "transactionCount": 15,
    "unreconciledCount": 5
  },
  "transactions": [...],
  "lastHandin": {
    "id": "handin-999",
    "handinDate": "2025-01-14",
    "status": "reconciled",
    "countedTotalCents": 80000
  }
}
```

**Authorization:**
- Employees can only access their own data
- Admins can access any employee

---

### 3. Create Manual Transaction

**`POST /api/cash/manual`**

Create a manual cash transaction not linked to a booking.

**Request Body:**
```json
{
  "amount": 100.50,
  "note": "Petty cash received from customer",
  "employeeId": "emp-123"  // Optional, defaults to current user
}
```

**Response:**
```json
{
  "ok": true,
  "transaction": {
    "id": "txn-890",
    "amountCents": 10050,
    "transactionType": "manual",
    "employeeId": "emp-123",
    "note": "Petty cash received from customer",
    "reconciled": false,
    "createdAt": "2025-01-15T14:20:00+05:30"
  }
}
```

---

### 4. Create Float Transaction

**`POST /api/cash/float`**

Create a float transaction (initial petty cash). **Admin only**.

**Request Body:**
```json
{
  "amount": 500.00,
  "employeeId": "emp-123",
  "note": "Opening float for shift"
}
```

**Response:**
```json
{
  "ok": true,
  "transaction": {
    "id": "txn-901",
    "amountCents": 50000,
    "transactionType": "float",
    "employeeId": "emp-123",
    "paymentSource": "float",
    "note": "Opening float for shift"
  }
}
```

---

### 5. Create Handin

**`POST /api/cash/handin`**

Submit a cash handin to reconcile transactions.

**Request Body:**
```json
{
  "employeeId": "emp-123",
  "handinDate": "2025-01-15",
  "transactionIds": ["txn-456", "txn-789", "txn-890"],
  "reportedTotalCents": 30000,
  "countedTotalCents": 29500,
  "varianceReason": "Missing ₹5.00 - customer walked away"  // Required if variance != 0
}
```

**Response:**
```json
{
  "ok": true,
  "handin": {
    "id": "handin-1001",
    "employeeId": "emp-123",
    "handinDate": "2025-01-15",
    "reportedTotalCents": 30000,
    "countedTotalCents": 29500,
    "varianceCents": -500,
    "status": "pending",
    "varianceReason": "Missing ₹5.00 - customer walked away",
    "createdAt": "2025-01-15T18:00:00+05:30"
  }
}
```

**Business Rules:**
- Only one pending handin per employee+date
- Variance reason required if counted != reported
- Transactions are marked as reconciled
- Creates activity log entry

---

### 6. Process Handin

**`POST /api/cash/handin/:id/process`**

Approve or reconcile a handin. **Admin only**.

**Path Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Handin ID |

**Request Body:**
```json
{
  "status": "approved"  // "approved" or "reconciled"
}
```

**Response:**
```json
{
  "ok": true,
  "handin": {
    "id": "handin-1001",
    "status": "approved",
    "processedBy": "admin-456",
    "processedAt": "2025-01-15T18:30:00+05:30"
  }
}
```

---

### 7. Create Adjustment

**`POST /api/cash/adjustment`**

Create an adjustment transaction. **Admin only**.

**Request Body:**
```json
{
  "employeeId": "emp-123",
  "amount": -10.00,  // Can be positive or negative
  "reason": "Variance correction from 2025-01-14 handin",
  "adminNote": "Approved by manager after review"  // Optional
}
```

**Response:**
```json
{
  "ok": true,
  "transaction": {
    "id": "txn-1002",
    "amountCents": -1000,
    "transactionType": "adjustment",
    "employeeId": "emp-123",
    "note": "Variance correction from 2025-01-14 handin",
    "metadata": {
      "adminNote": "Approved by manager after review",
      "adjustedBy": "admin-456"
    }
  }
}
```

---

### 8. Export Cash Data

**`GET /api/cash/export`**

Export cash data to CSV or JSON. **Admin only**.

**Query Parameters:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `startDate` | string (YYYY-MM-DD) | Yes | - | Start date for export |
| `endDate` | string (YYYY-MM-DD) | Yes | - | End date for export |
| `format` | string | No | csv | Export format: "csv" or "json" |
| `employeeId` | string | No | - | Filter by employee |

**Example:**
```
GET /api/cash/export?startDate=2025-01-01&endDate=2025-01-31&format=csv
```

**Response:**
- CSV file download with transactions and handins
- Or JSON response if format=json

**CSV Format:**
```
TRANSACTIONS
Date,Time,Employee,Amount,Type,Source,Booking ID,Note,Reconciled
2025-01-15,10:30:00,John Doe,100.00,collected,booking_payment,booking-789,Cash collected,No

HANDINS
Date,Employee,Reported,Counted,Variance,Status,Reason
2025-01-15,John Doe,300.00,295.00,-5.00,pending,Missing cash
```

---

### 9. Server-Sent Events

**`GET /api/cash/sse`**

Subscribe to real-time cash updates.

**Query Parameters:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `date` | string (YYYY-MM-DD) | No | Today | Date to subscribe to |

**Usage:**
```javascript
const eventSource = new EventSource('/api/cash/sse?date=2025-01-15');

eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);
  
  if (data.type === 'transaction_created') {
    console.log('New transaction:', data.transaction);
  }
  
  if (data.type === 'handin_created') {
    console.log('New handin:', data.handin);
  }
};
```

**Event Types:**
- `connected`: Initial connection established
- `transaction_created`: New transaction created
- `float_created`: Float transaction created
- `adjustment_created`: Adjustment created
- `handin_created`: Handin submitted
- `handin_processed`: Handin approved/reconciled

---

## Error Responses

All endpoints return errors in this format:

```json
{
  "message": "Error description"
}
```

**Common Status Codes:**
- `400`: Bad Request - Invalid input
- `401`: Unauthorized - Not authenticated
- `403`: Forbidden - Insufficient permissions
- `404`: Not Found - Resource doesn't exist
- `500`: Internal Server Error

---

## Data Types

### Transaction Types
- `collected`: Cash collected from customer
- `refund`: Cash refunded to customer (negative amount)
- `adjustment`: Admin adjustment (can be positive or negative)
- `float`: Initial petty cash (positive amount)
- `manual`: Manual entry not tied to booking

### Payment Sources
- `booking_payment`: Cash from booking payment
- `snacks`: Cash from snacks purchase
- `manual`: Manual entry
- `float`: Float/petty cash
- `refund`: Refund transaction

### Handin Statuses
- `pending`: Submitted, awaiting admin review
- `approved`: Approved by admin
- `reconciled`: Fully reconciled

---

## Best Practices

1. **Always use integer cents** for amounts in API calls to avoid floating-point issues
2. **Use venue timezone** for all date operations - the API handles conversion
3. **Provide variance reasons** when handin amounts don't match
4. **Test with --dry-run** before running backfill script in production
5. **Monitor SSE connections** and reconnect on disconnect
6. **Handle pagination** for large transaction sets
7. **Export regularly** for backup and external reconciliation

---

## Timezone Handling

All dates are interpreted in the **venue timezone** (configured in venue_settings table, default: Asia/Kolkata).

**Example:**
- Query parameter: `date=2025-01-15`
- Interpreted as: `2025-01-15 00:00:00` to `2025-01-15 23:59:59` in venue timezone
- Stored in DB: UTC timestamps
- Returned in API: ISO 8601 with timezone offset

---

## Migration & Backfill

See `backfill-cash-data.ts` for migrating historical data from bookings.

**Steps:**
1. Deploy schema changes
2. Run backfill with `--dry-run` flag
3. Review output and verify totals
4. Run backfill with `--commit` flag
5. Verify in database and reconcile with existing reports

---

## Support & Troubleshooting

**Issue:** Duplicate handin error
- **Cause:** Pending handin already exists for employee+date
- **Solution:** Complete or cancel existing handin first

**Issue:** Variance calculation mismatch
- **Cause:** Frontend sent incorrect variance calculation
- **Solution:** Variance is auto-calculated on backend: counted - reported

**Issue:** Timezone confusion
- **Cause:** Using browser timezone instead of venue timezone
- **Solution:** Always use API's `/api/cash` endpoint which handles timezone correctly

**Issue:** Transaction not appearing
- **Cause:** Created for wrong date due to timezone
- **Solution:** Check createdAt timestamp in DB, verify venue timezone setting
