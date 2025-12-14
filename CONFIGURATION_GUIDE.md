# Configuration Guide
## Real-Time Google Calendar → WhatsApp Automation

This guide explains where and how to configure all credentials and URLs for the system.

---

## 📍 Where to Configure Everything

### **All configuration is done via Environment Variables in the `.env` file**

You need to create/update a `.env` file in the **root directory** of your project with the following variables:

---

## 🔐 1. Google Calendar Credentials

### Where to Get Them:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable **Google Calendar API**:
   - Go to "APIs & Services" → "Library"
   - Search for "Google Calendar API"
   - Click "Enable"

4. Create OAuth 2.0 Credentials:
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "OAuth 2.0 Client ID"
   - Application type: "Web application"
   - Add Authorized redirect URI: `https://yourdomain.com/api/webhooks/booking`
   - Click "Create"
   - Copy the **Client ID** and **Client Secret**

### Where to Configure in Your Project:

Add these to your `.env` file:

```bash
# Google OAuth Credentials
GOOGLE_CLIENT_ID=your-google-client-id-here.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret-here
GOOGLE_REDIRECT_URI=https://yourdomain.com/api/webhooks/booking
```

### How the System Uses Them:

- **`server/google-oauth-manager.ts`** reads these variables
- **`server/google.ts`** uses them to create OAuth2 client
- The system automatically refreshes tokens when they expire
- Tokens are stored in the `google_tokens` database table

### Initial OAuth Flow:

After setting up credentials, you need to authorize the app once:

1. Visit: `https://yourdomain.com/api/webhooks/booking?code=AUTHORIZATION_CODE`
2. Or use the OAuth flow in your application
3. The system will exchange the code for tokens and store them
4. After that, tokens refresh automatically

---

## 📱 2. TurboDev WhatsApp API Configuration

### Where to Get Credentials:

1. Sign up at [TurboDev](https://turbodev.io/) or your WhatsApp API provider
2. Get your API credentials from the dashboard
3. You'll need:
   - **API URL** (endpoint for sending messages)
   - **API Token** (authentication token)

### Where to Configure in Your Project:

Add these to your `.env` file:

```bash
# TurboDev WhatsApp API
TURBODEV_API_URL=https://api.turbodev.io/v1/messages
TURBODEV_API_TOKEN=your-turbodev-api-token-here
```

### How the System Uses Them:

- **`server/whatsapp-service.ts`** reads these variables (lines 95-96)
- The `sendWhatsAppMessage()` function uses them to make API calls
- Messages are sent automatically when bookings are created

### API Request Format:

The system sends requests like this:

```javascript
POST https://api.turbodev.io/v1/messages
Headers:
  Authorization: Bearer your-turbodev-api-token-here
  Content-Type: application/json
Body:
{
  "to": "+919876543210",
  "message": "Your booking confirmation message...",
  "type": "text"
}
```

### If Your TurboDev API Uses Different Format:

If your TurboDev API expects a different format, you need to modify:

**File**: `server/whatsapp-service.ts`
**Function**: `sendWhatsAppMessage()` (around line 180)

Example modifications:

```typescript
// Current format
const response = await axios.post(
  turboDevUrl,
  {
    to: phoneNumber,
    message: message,
    type: 'text',
  },
  {
    headers: {
      'Authorization': `Bearer ${turboDevToken}`,
      'Content-Type': 'application/json',
    },
    timeout: 10000,
  }
);

// If your API uses different field names, change to:
const response = await axios.post(
  turboDevUrl,
  {
    phone: phoneNumber,        // Changed from 'to'
    text: message,             // Changed from 'message'
    messageType: 'text',       // Changed from 'type'
  },
  {
    headers: {
      'Authorization': `Bearer ${turboDevToken}`,
      'Content-Type': 'application/json',
    },
    timeout: 10000,
  }
);
```

---

## 🌐 3. Base URL Configuration (CRITICAL for Webhooks)

### What is BASE_URL?

This is the public URL where Google Calendar will send webhook notifications.

### Requirements:

- ✅ **MUST be HTTPS** (Google Calendar requires it)
- ✅ Must be publicly accessible from the internet
- ✅ Must point to your server

### Where to Configure:

Add to your `.env` file:

```bash
# Production
BASE_URL=https://yourdomain.com

# Or if using a subdomain
BASE_URL=https://api.yourdomain.com

# Or if using a specific port
BASE_URL=https://yourdomain.com:8443
```

### For Local Development:

Use **ngrok** to create a public HTTPS URL:

```bash
# Install ngrok
npm install -g ngrok

# Start your server
npm start

# In another terminal, create tunnel
ngrok http 5000

# Copy the HTTPS URL (e.g., https://abc123.ngrok.io)
# Add to .env:
BASE_URL=https://abc123.ngrok.io
```

### How the System Uses It:

- **`server/calendar-watch-manager.ts`** (line 52) constructs webhook URL:
  ```typescript
  const webhookUrl = `${baseUrl}/api/calendar/webhook`;
  ```
- This URL is registered with Google Calendar
- Google sends notifications to: `https://yourdomain.com/api/calendar/webhook`

### Webhook Endpoint:

The system automatically creates this endpoint:
- **URL**: `POST https://yourdomain.com/api/calendar/webhook`
- **Handler**: `server/calendar-webhook-handler.ts`
- **Registered in**: `server/routes.ts` (line 161)

---

## 🗄️ 4. Database Configuration

### Where to Configure:

Add to your `.env` file:

```bash
# PostgreSQL (Production)
DATABASE_URL=postgresql://username:password@host:5432/database_name

# Or SQLite (Development)
# No DATABASE_URL needed - uses local file
```

### How the System Uses It:

- **`server/db.ts`** reads `DATABASE_URL`
- If present: Uses PostgreSQL
- If absent: Uses SQLite (local file)

---

## 🎛️ 5. Feature Flags (Optional)

### Where to Configure:

Add to your `.env` file:

```bash
# Enable/disable calendar watch
CALENDAR_WATCH_ENABLED=true

# Enable/disable WhatsApp messages
WHATSAPP_ENABLED=true

# Sync window (days to sync from calendar)
CALENDAR_SYNC_WINDOW_DAYS=30
```

### How the System Uses Them:

- **`server/calendar-watch-manager.ts`** checks `CALENDAR_WATCH_ENABLED`
- **`server/whatsapp-service.ts`** checks `WHATSAPP_ENABLED`
- **`server/calendar-sync.ts`** uses `CALENDAR_SYNC_WINDOW_DAYS`

---

## 📝 Complete .env File Example

Create a file named `.env` in your project root:

```bash
# ============================================================================
# Google Calendar Configuration
# ============================================================================
GOOGLE_CLIENT_ID=123456789-abcdefghijklmnop.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-abcdefghijklmnopqrstuvwxyz
GOOGLE_REDIRECT_URI=https://yourdomain.com/api/webhooks/booking

# ============================================================================
# Server Configuration
# ============================================================================
# MUST be HTTPS for webhooks to work
BASE_URL=https://yourdomain.com

# Port (optional, defaults to 5000)
PORT=5000

# ============================================================================
# TurboDev WhatsApp API
# ============================================================================
TURBODEV_API_URL=https://api.turbodev.io/v1/messages
TURBODEV_API_TOKEN=your-turbodev-token-here

# ============================================================================
# Database
# ============================================================================
DATABASE_URL=postgresql://user:password@localhost:5432/rosae

# ============================================================================
# Feature Flags (optional)
# ============================================================================
CALENDAR_WATCH_ENABLED=true
WHATSAPP_ENABLED=true
CALENDAR_SYNC_WINDOW_DAYS=30

# ============================================================================
# Session & Security
# ============================================================================
SESSION_SECRET=your-random-secret-key-here
COOKIE_SECURE=true
NODE_ENV=production
```

---

## 🔍 How to Verify Configuration

### 1. Check Environment Variables are Loaded:

Add this to your code temporarily:

```typescript
console.log('Google Client ID:', process.env.GOOGLE_CLIENT_ID ? '✅ Set' : '❌ Missing');
console.log('TurboDev URL:', process.env.TURBODEV_API_URL ? '✅ Set' : '❌ Missing');
console.log('TurboDev Token:', process.env.TURBODEV_API_TOKEN ? '✅ Set' : '❌ Missing');
console.log('Base URL:', process.env.BASE_URL ? '✅ Set' : '❌ Missing');
```

### 2. Test Google OAuth:

```bash
# Check if tokens exist
curl http://localhost:5000/api/admin/calendar/watch/status
```

### 3. Test WhatsApp:

```bash
curl -X POST http://localhost:5000/api/test/whatsapp/send \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber": "9876543210"}'
```

### 4. Check Watch Channel:

```bash
# Should show active channel if HTTPS
curl http://localhost:5000/api/admin/calendar/watch/status
```

---

## 🚨 Common Issues & Solutions

### Issue 1: "Calendar watch requires HTTPS webhook URL"

**Cause**: BASE_URL is not HTTPS

**Solution**:
- Production: Use HTTPS domain
- Development: Use ngrok

```bash
ngrok http 5000
# Copy HTTPS URL to .env
BASE_URL=https://abc123.ngrok.io
```

### Issue 2: "No Google tokens found in storage"

**Cause**: OAuth flow not completed

**Solution**:
1. Complete OAuth authorization
2. Or manually insert tokens into database
3. Or use the OAuth callback endpoint

### Issue 3: "TurboDev API not configured"

**Cause**: Missing environment variables

**Solution**:
```bash
# Add to .env
TURBODEV_API_URL=https://api.turbodev.io/v1/messages
TURBODEV_API_TOKEN=your-token-here
```

### Issue 4: WhatsApp messages not sending

**Cause**: Wrong API format or credentials

**Solution**:
1. Check TurboDev dashboard for correct API format
2. Verify token is valid
3. Check logs for specific error
4. Modify `server/whatsapp-service.ts` if API format is different

---

## 📂 Files That Read Configuration

| File | Variables Used |
|------|----------------|
| `server/google-oauth-manager.ts` | GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI |
| `server/calendar-watch-manager.ts` | BASE_URL, CALENDAR_WATCH_ENABLED |
| `server/whatsapp-service.ts` | TURBODEV_API_URL, TURBODEV_API_TOKEN, WHATSAPP_ENABLED |
| `server/db.ts` | DATABASE_URL |
| `server/index.ts` | PORT, SESSION_SECRET, COOKIE_SECURE |

---

## 🔄 Updating Configuration

### After Changing .env:

1. **Restart the server**:
   ```bash
   # Stop server (Ctrl+C)
   # Start again
   npm start
   ```

2. **Verify changes loaded**:
   ```bash
   # Check watch status
   curl http://localhost:5000/api/admin/calendar/watch/status
   ```

3. **If watch channel needs update**:
   ```bash
   # Stop old channel
   curl -X POST http://localhost:5000/api/admin/calendar/watch/stop
   
   # Start new channel with new BASE_URL
   curl -X POST http://localhost:5000/api/admin/calendar/watch/start
   ```

---

## ✅ Configuration Checklist

Before deploying, verify:

- [ ] `.env` file created in project root
- [ ] `GOOGLE_CLIENT_ID` set
- [ ] `GOOGLE_CLIENT_SECRET` set
- [ ] `GOOGLE_REDIRECT_URI` set (with your domain)
- [ ] `BASE_URL` set to HTTPS URL
- [ ] `TURBODEV_API_URL` set
- [ ] `TURBODEV_API_TOKEN` set
- [ ] `DATABASE_URL` set (for PostgreSQL)
- [ ] OAuth flow completed (tokens in database)
- [ ] Server restarted after configuration
- [ ] Watch channel initialized successfully
- [ ] Test WhatsApp message sent successfully

---

## 📞 Need Help?

1. Check server logs for specific errors
2. Use admin API to check status:
   ```bash
   curl http://localhost:5000/api/admin/calendar/watch/status
   ```
3. Test individual components:
   - OAuth: Check `google_tokens` table
   - Watch: Check logs for "✅ Google Calendar watch initialized"
   - WhatsApp: Use test endpoint
4. Review `DEPLOYMENT_CHECKLIST.md` for detailed steps

---

**Remember**: All configuration is in the `.env` file. No code changes needed for credentials!
