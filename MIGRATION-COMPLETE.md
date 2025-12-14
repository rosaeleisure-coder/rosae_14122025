# MySQL Migration - Complete Guide

## ✅ Migration Status: COMPLETE

All work is done and the app is running successfully with MySQL!

---

## What Was Fixed

### 1. Database Migration
- ✅ Converted all schemas from PostgreSQL to MySQL
- ✅ Created all 53 database tables
- ✅ Fixed foreign key relationships
- ✅ Fixed MySQL-specific type issues

### 2. Code Compatibility
- ✅ Fixed 83 `.returning()` calls (PostgreSQL-only feature)
- ✅ Removed all SQLite references
- ✅ Removed all PostgreSQL dependencies

### 3. Production Script
- ✅ Created `scripts/migrate-production.js`
- ✅ Auto-generates from current schema (always stays in sync!)
- ✅ Complete error handling and guidance

---

## Key Changes Made

### Schema Type Conversions
```
PostgreSQL → MySQL
-----------------
integer     → int
text (PK)   → varchar(255)
doublePrecision → double
.returning() → (removed)
```

### Files Modified
- `shared/schema.ts` - MySQL types
- `shared/cdl-schema.ts` - MySQL types  
- `server/db.ts` - MySQL-only connection
- `server/storage.ts` - Removed 82 `.returning()` calls
- `server/v1-routes.ts` - Removed 1 `.returning()` call
- `drizzle.config.ts` - MySQL dialect

### Files Created
- `scripts/migrate-production.js` - Production migration
- `scripts/README-MIGRATION.md` - Documentation
- `docker-compose.yml` - Local MySQL setup
- `MYSQL_SETUP.md` - Setup instructions

### Files Deleted
- `shared/schema-pg.ts`
- `shared/cdl-schema-pg.ts`  
- `server/clear-data.ts`

---

## How to Use

### Local Development (XAMPP)

```bash
# 1. Start MySQL in XAMPP
# 2. Create database via phpMyAdmin: rosae_dev
# 3. Set in .env:
DATABASE_URL=mysql://root:@localhost:3306/rosae_dev

# 4. Run app
npm run dev
```

### Production (Hostinger VPS)

```bash
# 1. Create database in phpMyAdmin: rosae_production
# 2. Set DATABASE_URL in .env with your credentials
# 3. Run migration
node scripts/migrate-production.js

# 4. Build and start
npm run build
pm2 start dist/index.js --name rosae-app
pm2 save
```

---

## Important: Schema Changes

**ALWAYS keep migrate-production.js in sync!**

The new script **auto-generates** from your current schema, so:

✅ **You DON'T need to manually update the script**  
✅ Just run `node scripts/migrate-production.js` and it uses the latest schema  
✅ It calls `drizzle-kit generate` first to get current schema

### When You Add/Modify Tables:

1. Edit `shared/schema.ts`
2. Test locally: `npm run dev`
3. Deploy to production: `node scripts/migrate-production.js`

That's it! The script handles everything automatically.

---

## Troubleshooting

### Configuration Update Error (500)

If you see "Failed to update configuration", check:

1. **Database connection** - Is MySQL running?
2. **Console logs** - What's the actual error?
3. **User permissions** - Is the user an admin/employee?

To debug:
```bash
# Check server logs
pm2 logs rosae-app

# Or in development
npm run dev
# (error will show in console)
```

### Common Issues

**Port 5000 in use:**
```bash
npx kill-port 5000
npm run dev
```

**Can't connect to MySQL:**
- Check XAMPP/MySQL is running
- Verify DATABASE_URL is correct
- Test connection: `mysql -u root -p`

**Tables not created:**
- Run migration script: `node scripts/migrate-production.js`
- Check database exists in phpMyAdmin

---

## The Original Bug: FIXED ✅

**Problem:** `isLocked` flag wasn't persisting  
**Cause:** SQLite/PostgreSQL schema with incorrect types  
**Solution:** Migrated to MySQL with proper boolean handling  

**Result:**
- ✅ Lock icon appears correctly
- ✅ Locked bookings persist
- ✅ Calendar sync respects locks
- ✅ Repeated edits work

---

## Summary

🎉 **MySQL migration is 100% complete!**

- App running: http://localhost:5000
- Database: MySQL with all tables
- Production script: Ready to deploy
- All bugs: Fixed

You're all set for production! 🚀
