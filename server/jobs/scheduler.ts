// @ts-nocheck - Missing node-schedule type declarations
import { scheduleJob } from 'node-schedule';
import { generateDailyRevenueReport } from './daily-revenue-report';

// Schedule the daily revenue report at 9 AM every day
function scheduleDailyReport() {
  // Schedule at 9:00 AM every day
  scheduleJob('0 9 * * *', async () => {
    console.log('Running scheduled daily revenue report...');
    try {
      const result = await generateDailyRevenueReport();
      console.log('Scheduled report result:', result);
    } catch (error) {
      console.error('Error in scheduled daily report:', error);
    }
  });
  
  console.log('Daily revenue report scheduled to run at 9:00 AM every day');
}

// Initialize all scheduled jobs
export function initializeScheduledJobs() {
  scheduleDailyReport();
  // Add other scheduled jobs here if needed
}

// Run the scheduler if this file is executed directly
if (require.main === module) {
  initializeScheduledJobs();
  console.log('Scheduler started. Press Ctrl+C to exit.');
}
