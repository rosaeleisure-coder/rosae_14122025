import { db } from '../db';
import { bookings } from '@shared/schema';
import { and, eq, gte, lte, sql } from 'drizzle-orm';
import { format, addDays } from 'date-fns';
import axios from 'axios';

interface DailyRevenueResult {
  success: boolean;
  message: string;
  revenue?: {
    date: string;
    cash: number;
    upi: number;
    snacks: number;
    total: number;
    bookingCount: number;
  };
  errors?: string[];
}

// Types
type DailyRevenue = {
  date: string;
  cash: number;
  upi: number;
  snacks: number;
  total: number;
  bookingCount: number;
};

/**
 * Fetches a random inspirational quote
 */
async function fetchDailyQuote(): Promise<string> {
  // Try multiple quote APIs with timeout
  const quoteAPIs = [
    {
      url: 'https://api.quotable.io/random',
      transform: (data: any) => `${data.content} - ${data.author}`
    },
    {
      url: 'https://zenquotes.io/api/random',
      transform: (data: any) => `${data[0]?.q} - ${data[0]?.a}`
    },
    {
      url: 'https://api.forismatic.com/api/1.0/?method=getQuote&format=json&lang=en',
      transform: (data: any) => `${data.quoteText} - ${data.quoteAuthor || 'Unknown'}`
    }
  ];

  // Try each API in sequence
  for (const api of quoteAPIs) {
    try {
      console.log(`Attempting to fetch quote from: ${api.url}`);
      const response = await axios.get(api.url, {
        timeout: 5000, // 5 second timeout
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      
      if (response.data) {
        // Transform quote - remove the "Daily Inspiration:" prefix
        const quoteText = api.transform(response.data);
        // Extract just the quote content without the prefix
        const cleanQuote = quoteText.replace(/💫 \*Daily Inspiration:\* /, '');
        console.log('✅ Successfully fetched quote');
        return cleanQuote;
      }
    } catch (error) {
      console.warn(`Failed to fetch from ${api.url}:`, error instanceof Error ? error.message : 'Unknown error');
      // Continue to next API
    }
  }
  
  // If all APIs fail, use fallback
  console.log('Using fallback quote - all APIs failed');
  return 'Start your day with a positive thought!';
}

/**
 * Calculates daily revenue for a given date
 */
async function calculateDailyRevenue(date: Date): Promise<DailyRevenue> {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  // First, get the formatted date strings for the query
  const startDateStr = format(startOfDay, 'yyyy-MM-dd');
  const endDateStr = format(endOfDay, 'yyyy-MM-dd');
  
  // Get all visited bookings for the date
  const dayBookings = await db.select().from(bookings).where(
    and(
      gte(bookings.bookingDate, startDateStr),
      lte(bookings.bookingDate, endDateStr),
      eq(bookings.visited, true)
    )
  );

  // Calculate totals
  let cash = 0;
  let upi = 0;
  let snacks = 0;

  for (const booking of dayBookings) {
    cash += (booking.cashAmount || 0) + (booking.snacksCash || 0);
    upi += (booking.upiAmount || 0) + (booking.snacksUpi || 0);
    snacks += (booking.snacksAmount || 0);
  }

  const total = cash + upi;

  return {
    date: format(date, 'yyyy-MM-dd'),
    cash,
    upi,
    snacks,
    total,
    bookingCount: dayBookings.length
  };
}

/**
 * Sends daily revenue report via WhatsApp using the configured webhook
 */
async function sendWhatsAppMessage(revenue: DailyRevenue, quote: string, monthToDateRevenue: number): Promise<boolean> {
  // Check if WhatsApp is enabled
  const whatsappEnabled = process.env.WHATSAPP_ENABLED !== 'false';
  if (!whatsappEnabled) {
    console.log('⏭️  WhatsApp disabled - skipping daily revenue report');
    return false;
  }

  const webhookUrl = process.env.DAILY_REPORT_WEBHOOK_URL || process.env.TURBODEV_API_URL;
  const phoneNumbers = process.env.DAILY_REPORT_RECIPIENTS?.split(',').map(p => p.trim()) || [];
  
  if (!webhookUrl) {
    console.error('No webhook URL configured for daily report');
    return false;
  }

  if (phoneNumbers.length === 0) {
    console.warn('No phone numbers configured for daily report');
    return false;
  }

  const errors: string[] = [];
  let successCount = 0;

  for (const phoneNumber of phoneNumbers) {
    if (!phoneNumber) continue;

    try {
      // Build payload with individual fields (like confirmation messages)
      const payload = {
        greeting: 'Hello Amigo,',
        quote: quote,
        report_date: revenue.date,
        cash: revenue.cash.toFixed(2),
        upi: revenue.upi.toFixed(2),
        snacks: revenue.snacks.toFixed(2),
        bookings: revenue.bookingCount.toString(),
        total_revenue: revenue.total.toFixed(2),
        total_revenue_till_date: monthToDateRevenue.toFixed(2),
        phone: phoneNumber,
        closing: 'Best Regards',
        signature: 'Rosae'
      };

      const response = await axios.post(
        webhookUrl,
        payload,
        {
          headers: {
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      if (response.status >= 200 && response.status < 300) {
        console.log(`Message sent to ${phoneNumber}`);
        successCount++;
      } else {
        errors.push(`Failed to send to ${phoneNumber}: ${response.statusText}`);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error(`Error sending to ${phoneNumber}:`, errorMessage);
      errors.push(`Error sending to ${phoneNumber}: ${errorMessage}`);
    }
  }

  return successCount > 0 && errors.length === 0;
}

/**
 * Calculates month-to-date total revenue
 */
async function calculateMonthToDateRevenue(date: Date): Promise<number> {
  // Get first day of the month
  const firstDayOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
  const startDateStr = format(firstDayOfMonth, 'yyyy-MM-dd');
  const endDateStr = format(date, 'yyyy-MM-dd');
  
  // Get all visited bookings for the month up to the given date
  const monthBookings = await db.select().from(bookings).where(
    and(
      gte(bookings.bookingDate, startDateStr),
      lte(bookings.bookingDate, endDateStr),
      eq(bookings.visited, true)
    )
  );

  // Calculate total revenue
  let totalRevenue = 0;
  for (const booking of monthBookings) {
    const cash = (booking.cashAmount || 0) + (booking.snacksCash || 0);
    const upi = (booking.upiAmount || 0) + (booking.snacksUpi || 0);
    totalRevenue += cash + upi;
  }

  return totalRevenue;
}

/**
 * Main function to generate and send daily revenue report
 * Called by Google Cloud Scheduler daily at 9:00 AM Asia/Kolkata
 */
export async function generateDailyRevenueReport(): Promise<DailyRevenueResult> {
  const result: DailyRevenueResult = {
    success: false,
    message: '',
    errors: []
  };

  try {
    // Use previous day's date (yesterday) for the report
    const reportDate = new Date();
    reportDate.setDate(reportDate.getDate() - 1);
    
    const dateString = format(reportDate, 'yyyy-MM-dd');
    console.log(`Generating daily revenue report for ${dateString}`);
    
    // Get revenue data
    const revenue = await calculateDailyRevenue(reportDate);
    
    // Get month-to-date total revenue
    const monthToDateRevenue = await calculateMonthToDateRevenue(reportDate);
    
    // Get daily quote
    const quote = await fetchDailyQuote();
    
    // Send message with individual fields
    const sendResult = await sendWhatsAppMessage(revenue, quote, monthToDateRevenue);
    
    if (sendResult) {
      result.success = true;
      result.message = 'Daily revenue report sent successfully';
      result.revenue = revenue;
    } else {
      result.message = 'Failed to send some or all messages';
      result.errors?.push('Failed to send some or all messages');
    }
    
    console.log(result.message);
    return result;
    
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error generating daily revenue report:', error);
    
    result.message = `Error: ${errorMessage}`;
    result.errors = [errorMessage];
    return result;
  }
}

// Run if executed directly (for testing)
if (import.meta.url === `file://${process.argv[1]}`) {
  // Parse command line arguments for custom date (for testing)
  const args = process.argv.slice(2);
  let targetDate: Date | undefined;
  
  if (args.length > 0) {
    // Expecting date in YYYY-MM-DD format
    const [year, month, day] = args[0].split('-').map(Number);
    if (year && month && day) {
      targetDate = new Date(year, month - 1, day);
      console.log(`Using custom date: ${targetDate.toISOString().split('T')[0]}`);
    }
  }

  // Run the report
  (async () => {
    try {
      const result = await generateDailyRevenueReport();
      console.log('Report Result:', {
        success: result.success,
        message: result.message,
        revenue: result.revenue,
        errorCount: result.errors?.length || 0
      });
      process.exit(result.success ? 0 : 1);
    } catch (error) {
      console.error('Unhandled error:', error);
      process.exit(1);
    }
  })();
}
