# Google Cloud Scheduler Configuration

## Overview

This document provides detailed configuration for Google Cloud Scheduler jobs that trigger the WhatsApp reminder system.

## Prerequisites

1. Google Cloud Platform account
2. Project created in GCP
3. Billing enabled (required for Cloud Scheduler)
4. Cloud Scheduler API enabled
5. Your application deployed and accessible via HTTPS

## Enable Cloud Scheduler API

### Via Console:
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project
3. Navigate to "APIs & Services" > "Library"
4. Search for "Cloud Scheduler API"
5. Click "Enable"

### Via gcloud CLI:
```bash
gcloud services enable cloudscheduler.googleapis.com
```

## Job Configurations

### Job 1: Day-Before Reminders

**Purpose**: Send reminders at 12:00 PM for tomorrow's bookings

**Configuration**:
- **Name**: `rosae-day-before-reminders`
- **Frequency**: `0 12 * * *` (Daily at 12:00 PM)
- **Timezone**: `Asia/Kolkata`
- **Target Type**: HTTP
- **URL**: `https://your-domain.com/api/reminders/day-before`
- **HTTP Method**: POST
- **Headers**:
  - `X-ROSAE-SECRET: your-secret-here`
  - `Content-Type: application/json`

**Create via gcloud**:
```bash
gcloud scheduler jobs create http rosae-day-before-reminders \
  --schedule="0 12 * * *" \
  --time-zone="Asia/Kolkata" \
  --uri="https://your-domain.com/api/reminders/day-before" \
  --http-method=POST \
  --headers="X-ROSAE-SECRET=your-secret-here,Content-Type=application/json" \
  --description="Send day-before reminders for tomorrow's bookings" \
  --attempt-deadline=30s
```

**Create via Console**:
1. Go to Cloud Scheduler in GCP Console
2. Click "Create Job"
3. Fill in the details above
4. Click "Create"

---

### Job 2: 1-Hour Before Reminders

**Purpose**: Send reminders for shows starting in 55-65 minutes

**Configuration**:
- **Name**: `rosae-one-hour-reminders`
- **Frequency**: `*/5 * * * *` (Every 5 minutes)
- **Timezone**: `Asia/Kolkata`
- **Target Type**: HTTP
- **URL**: `https://your-domain.com/api/reminders/one-hour`
- **HTTP Method**: POST
- **Headers**:
  - `X-ROSAE-SECRET: your-secret-here`
  - `Content-Type: application/json`

**Create via gcloud**:
```bash
gcloud scheduler jobs create http rosae-one-hour-reminders \
  --schedule="*/5 * * * *" \
  --time-zone="Asia/Kolkata" \
  --uri="https://your-domain.com/api/reminders/one-hour" \
  --http-method=POST \
  --headers="X-ROSAE-SECRET=your-secret-here,Content-Type=application/json" \
  --description="Send 1-hour before reminders" \
  --attempt-deadline=30s
```

---

### Job 3: 30-Minute Before Reminders

**Purpose**: Send reminders for shows starting in 25-35 minutes

**Configuration**:
- **Name**: `rosae-half-hour-reminders`
- **Frequency**: `*/5 * * * *` (Every 5 minutes)
- **Timezone**: `Asia/Kolkata`
- **Target Type**: HTTP
- **URL**: `https://your-domain.com/api/reminders/half-hour`
- **HTTP Method**: POST
- **Headers**:
  - `X-ROSAE-SECRET: your-secret-here`
  - `Content-Type: application/json`

**Create via gcloud**:
```bash
gcloud scheduler jobs create http rosae-half-hour-reminders \
  --schedule="*/5 * * * *" \
  --time-zone="Asia/Kolkata" \
  --uri="https://your-domain.com/api/reminders/half-hour" \
  --http-method=POST \
  --headers="X-ROSAE-SECRET=your-secret-here,Content-Type=application/json" \
  --description="Send 30-minute before reminders" \
  --attempt-deadline=30s
```

---

## Cron Schedule Syntax

Cloud Scheduler uses standard cron format:
```
* * * * *
│ │ │ │ │
│ │ │ │ └─── Day of week (0-7, Sunday = 0 or 7)
│ │ │ └───── Month (1-12)
│ │ └─────── Day of month (1-31)
│ └───────── Hour (0-23)
└─────────── Minute (0-59)
```

**Examples**:
- `0 12 * * *` - Daily at 12:00 PM
- `*/5 * * * *` - Every 5 minutes
- `0 */2 * * *` - Every 2 hours
- `0 9-17 * * 1-5` - Every hour from 9 AM to 5 PM, Monday to Friday

## Management Commands

### List All Jobs:
```bash
gcloud scheduler jobs list
```

### View Job Details:
```bash
gcloud scheduler jobs describe rosae-day-before-reminders
```

### Update a Job:
```bash
gcloud scheduler jobs update http rosae-day-before-reminders \
  --schedule="0 11 * * *"  # Change to 11 AM
```

### Pause a Job:
```bash
gcloud scheduler jobs pause rosae-day-before-reminders
```

### Resume a Job:
```bash
gcloud scheduler jobs resume rosae-day-before-reminders
```

### Delete a Job:
```bash
gcloud scheduler jobs delete rosae-day-before-reminders
```

### Run a Job Manually (for testing):
```bash
gcloud scheduler jobs run rosae-day-before-reminders
```

## Monitoring and Logging

### View Job Execution Logs:
```bash
# View all Cloud Scheduler logs
gcloud logging read "resource.type=cloud_scheduler_job" --limit=50

# View logs for specific job
gcloud logging read "resource.type=cloud_scheduler_job AND resource.labels.job_id=rosae-day-before-reminders" --limit=20

# View only errors
gcloud logging read "resource.type=cloud_scheduler_job AND severity>=ERROR" --limit=20
```

### View Job History in Console:
1. Go to Cloud Scheduler in GCP Console
2. Click on job name
3. View "Logs" tab

### Set Up Alerts:

Create an alert policy for failed jobs:

```bash
gcloud alpha monitoring policies create \
  --notification-channels=CHANNEL_ID \
  --display-name="Reminder Job Failures" \
  --condition-display-name="Job Failed" \
  --condition-threshold-value=1 \
  --condition-threshold-duration=60s \
  --condition-filter='resource.type="cloud_scheduler_job" AND severity>=ERROR'
```

## Retry Configuration

Cloud Scheduler automatically retries failed jobs with exponential backoff.

**Default Retry Settings**:
- Max retry attempts: 3
- Min backoff: 5 seconds
- Max backoff: 1 hour
- Max doublings: 5

**Custom Retry Configuration**:
```bash
gcloud scheduler jobs create http rosae-day-before-reminders \
  --schedule="0 12 * * *" \
  --time-zone="Asia/Kolkata" \
  --uri="https://your-domain.com/api/reminders/day-before" \
  --http-method=POST \
  --headers="X-ROSAE-SECRET=your-secret-here,Content-Type=application/json" \
  --max-retry-attempts=5 \
  --max-retry-duration=600s \
  --min-backoff-duration=10s \
  --max-backoff-duration=3600s \
  --max-doublings=5
```

## Security Best Practices

### 1. Use Strong Secrets
```bash
# Generate a secure secret
openssl rand -hex 32
```

### 2. Rotate Secrets Regularly
```bash
# Update job with new secret
gcloud scheduler jobs update http rosae-day-before-reminders \
  --headers="X-ROSAE-SECRET=new-secret-here,Content-Type=application/json"

# Update .env file on your server
# Restart application
```

### 3. Use HTTPS Only
- Always use `https://` URLs
- Never use `http://` in production

### 4. Restrict Access
- Use Cloud IAM to limit who can modify jobs
- Use Secret Manager for storing secrets

### 5. Monitor Unauthorized Attempts
- Set up alerts for 401 errors
- Review logs regularly

## Cost Estimation

**Cloud Scheduler Pricing** (as of 2024):
- First 3 jobs per month: Free
- Additional jobs: $0.10 per job per month

**For this setup**:
- 3 jobs total
- **Cost: $0.00/month** (within free tier)

**Note**: Costs may vary by region and usage. Check [GCP Pricing](https://cloud.google.com/scheduler/pricing) for current rates.

## Troubleshooting

### Issue: Job not executing

**Check**:
1. Job is not paused: `gcloud scheduler jobs describe JOB_NAME`
2. Schedule is correct
3. Timezone is correct
4. Target URL is accessible

### Issue: Job failing with 401

**Solution**:
- Verify X-ROSAE-SECRET matches between Cloud Scheduler and .env
- Check application logs

### Issue: Job failing with timeout

**Solution**:
- Increase `--attempt-deadline` (default 15s, max 30s)
- Optimize application endpoint performance
- Check application logs for slow queries

### Issue: Job succeeding but reminders not sent

**Check**:
1. Application logs for errors
2. TurboDev webhook status
3. Database has bookings with phone numbers
4. Reminder flags are not already set

## Testing

### Test Job Manually:
```bash
# Run job immediately
gcloud scheduler jobs run rosae-day-before-reminders

# Check logs
gcloud logging read "resource.type=cloud_scheduler_job AND resource.labels.job_id=rosae-day-before-reminders" --limit=5
```

### Test with cURL:
```bash
# Simulate Cloud Scheduler request
curl -X POST https://your-domain.com/api/reminders/day-before \
  -H "X-ROSAE-SECRET: your-secret-here" \
  -H "Content-Type: application/json"
```

## Maintenance

### Regular Tasks:
1. **Weekly**: Review job execution logs
2. **Monthly**: Check success/failure rates
3. **Quarterly**: Rotate REMINDER_SECRET
4. **Annually**: Review and optimize schedules

### Backup Configuration:
```bash
# Export job configurations
gcloud scheduler jobs describe rosae-day-before-reminders --format=json > day-before-job.json
gcloud scheduler jobs describe rosae-one-hour-reminders --format=json > one-hour-job.json
gcloud scheduler jobs describe rosae-half-hour-reminders --format=json > half-hour-job.json
```

## Advanced Configuration

### Using Service Accounts:
```bash
# Create service account
gcloud iam service-accounts create reminder-scheduler

# Grant permissions
gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:reminder-scheduler@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/cloudscheduler.jobRunner"

# Use in job
gcloud scheduler jobs create http rosae-day-before-reminders \
  --schedule="0 12 * * *" \
  --uri="https://your-domain.com/api/reminders/day-before" \
  --oidc-service-account-email="reminder-scheduler@PROJECT_ID.iam.gserviceaccount.com"
```

### Using Secret Manager:
```bash
# Store secret in Secret Manager
echo -n "your-secret-here" | gcloud secrets create reminder-secret --data-file=-

# Reference in job (requires additional setup)
```

## Migration from Other Schedulers

### From cron:
- Convert cron syntax to Cloud Scheduler format
- Replace cron job with Cloud Scheduler HTTP job
- Test thoroughly before removing cron job

### From node-cron:
- Remove node-cron package and code
- Create Cloud Scheduler jobs
- Update application to use HTTP endpoints instead of scheduled functions

---

**Your Cloud Scheduler jobs are now configured and ready!** 🎉
