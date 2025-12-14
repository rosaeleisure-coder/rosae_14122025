# Production Database Migration

## Quick Start

### On Your Hostinger VPS:

1. **Create the database in phpMyAdmin**:
   - Log into Hostinger control panel
   - Open phpMyAdmin
   - Click "New" → Database name: `rosae_production`
   - Click "Create"

2. **Set DATABASE_URL in `.env`**:
   ```bash
   DATABASE_URL=mysql://your_user:your_password@localhost:3306/rosae_production
   ```

3. **Run the migration**:
   ```bash
   node scripts/migrate-production.js
   ```

## What This Script Does

✅ Creates all 53 database tables  
✅ Sets up foreign key relationships  
✅ Fixes known MySQL compatibility issues  
✅ Idempotent - safe to run multiple times  
✅ Clear progress reporting  
✅ Handles errors gracefully  

## Output Example

```
🚀 Rosae Database Migration

Database: mysql://root:***@localhost:3306/rosae_production

✅ Connected successfully

📋 Found 135 migration statements

⏳ Creating tables...

✓ [135/135] Created

🔧 Applying fixes for known issues...

✅ customer_tickets table ready
✅ infrastructure_issue_comments FK added
✅ cdl_links created
✅ cdl_submissions created
✅ cdl_coupon_usage created
✅ cdl_testimonials created

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ MIGRATION COMPLETE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📊 Summary:
   Created: 130 tables
   Skipped: 5 (already exist)
   Errors:  0 (non-critical)

🎉 Database is ready for production!
```

## Troubleshooting

### "DATABASE_URL is not set"
Add this to your `.env` file:
```
DATABASE_URL=mysql://username:password@localhost:3306/database_name
```

### "Access denied"
Check your MySQL username and password in the DATABASE_URL

### "Database does not exist"
Create the database in phpMyAdmin first

### "Cannot connect to MySQL"
Ensure MySQL is running:
```bash
systemctl status mysql
# or
service mysql status
```

## For Local Testing

You can also test this script locally with XAMPP:

```bash
# Make sure XAMPP MySQL is running
# Set DATABASE_URL in .env for local database
DATABASE_URL=mysql://root:@localhost:3306/rosae_dev

# Run migration
node scripts/migrate-production.js
```

## After Migration

Start your application:
```bash
npm run build
pm2 start dist/index.js --name rosae-app
pm2 save
```

Check status:
```bash
pm2 status
pm2 logs rosae-app
```
