# Local MySQL Setup

## Quick Start with Docker

1. **Start MySQL**:
   ```bash
   docker-compose up -d
   ```

2. **Set DATABASE_URL in `.env`**:
   ```env
   DATABASE_URL=mysql://rosae_user:rosae_password@localhost:3306/rosae_dev
   ```

3. **Run your application**:
   ```bash
   npm run dev
   ```

## Production Setup (Hostinger VPS)

### Using phpMyAdmin

1. Log into Hostinger control panel
2. Open **phpMyAdmin**
3. Create database: `rosae_production`
4. Note your MySQL credentials

### Set DATABASE_URL

In your VPS `.env` file:
```env
DATABASE_URL=mysql://your_username:your_password@localhost:3306/rosae_production
```

### Deploy

```bash
npm install
npm run build
pm2 start dist/index.js --name rosae-app
```

## Troubleshooting

### Connection Refused
- Ensure MySQL is running: `docker ps` or `systemctl status mysql`
- Check port 3306 is not blocked

### Authentication Failed
- Verify credentials in DATABASE_URL
- For Hostinger, use credentials from phpMyAdmin

### Database Not Found
- Create the database in phpMyAdmin or via command line:
  ```sql
  CREATE DATABASE rosae_production;
  ```
