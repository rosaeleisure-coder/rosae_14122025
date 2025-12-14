import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

// Types for our shared data
export interface DailyRevenueData {
  date: string;
  revenue: number;
  bookings: number;
  refunded: number;
}

export interface PaymentMethodsData {
  cash: number;
  upi: number;
}

export interface TimeSlotData {
  timeSlot: string;
  bookings: number;
  revenue: number;
}

export interface BookingData {
  id: string;
  bookingDate: string;
  customerName?: string;
  theatreName: string;
  timeSlot: string;
  guests: number;
  phoneNumber?: string;
  totalAmount: number;
  cashAmount: number;
  upiAmount: number;
  snacksAmount?: number;
  snacksCash?: number;
  snacksUpi?: number;
  refundStatus?: string;
  refundAmount?: number;
  isEighteenPlus: boolean;
  visited: boolean;
  repeatCount: number;
  createdByName?: string;
  createdByEmail?: string;
  createdBy?: string;
}

export interface RevenueKPIs {
  totalRevenue: number;
  totalBookings: number;
  totalRefunds: number;
  cashAmount: number;
  upiAmount: number;
  totalPayments: number;
  cashPercentage: number;
  upiPercentage: number;
  avgRevenuePerBooking: number;
  monthTotalRevenue: number;
  monthTotalBookings: number;
  monthRefundedCount: number;
  firstHalfRevenue: number;
  secondHalfRevenue: number;
  revenueChange: number;
}

// Centralized revenue data management hook
export function useRevenueData(month?: string) {
  const queryClient = useQueryClient();

  // Default to current month if not provided
  const currentMonth = useMemo(() => {
    if (month) return month;
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }, [month]);

  const getMonthRange = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 0);
    const toIso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split('T')[0];
    return { startDate: toIso(start), endDate: toIso(end) };
  };

  const monthRange = getMonthRange(currentMonth);

  // Daily revenue query
  const { data: dailyRevenue = [], isLoading: isDailyRevenueLoading, error: dailyRevenueError } = useQuery<DailyRevenueData[]>({
    queryKey: ["analytics", "daily-revenue", monthRange.startDate, monthRange.endDate],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set('startDate', monthRange.startDate);
      params.set('endDate', monthRange.endDate);
      const res = await fetch(`/api/analytics/daily-revenue?${params.toString()}`, { credentials: 'include', cache: 'no-store' });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    staleTime: 10000,
    refetchInterval: 30000,
  });

  // Payment methods query
  const { data: paymentMethods, isLoading: isPaymentMethodsLoading, error: paymentMethodsError } = useQuery<PaymentMethodsData>({
    queryKey: ["analytics", "payment-methods", monthRange.startDate, monthRange.endDate],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set('startDate', monthRange.startDate);
      params.set('endDate', monthRange.endDate);
      const res = await fetch(`/api/analytics/payment-methods?${params.toString()}`, { credentials: 'include', cache: 'no-store' });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    staleTime: 10000,
    refetchInterval: 30000,
  });

  // Time slots query
  const { data: timeSlots = [], isLoading: isTimeSlotsLoading, error: timeSlotsError } = useQuery<TimeSlotData[]>({
    queryKey: ["analytics", "time-slots", monthRange.startDate, monthRange.endDate],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set('startDate', monthRange.startDate);
      params.set('endDate', monthRange.endDate);
      const res = await fetch(`/api/analytics/time-slots?${params.toString()}`, { credentials: 'include', cache: 'no-store' });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    staleTime: 10000,
    refetchInterval: 30000,
  });

  // Recent bookings query
  const { data: recentBookings = [], isLoading: isRecentBookingsLoading, error: recentBookingsError } = useQuery<BookingData[]>({
    queryKey: ["bookings", 1, 20],
    queryFn: async () => {
      const search = new URLSearchParams({ page: '1', pageSize: '20' });
      const res = await fetch(`/api/bookings?${search.toString()}`, { credentials: 'include', cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load recent bookings');
      const data = await res.json();
      // Handle both array and object response formats
      return Array.isArray(data) ? data : (data.bookings || []);
    },
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    staleTime: 10000,
    refetchInterval: 30000,
  });

  // Revenue progress query
  const { data: revenueProgress, isLoading: isRevenueProgressLoading } = useQuery({
    queryKey: ["revenue", "progress", currentMonth],
    queryFn: async () => {
      const res = await fetch(`/api/revenue/progress?month=${currentMonth}`, { credentials: "include", cache: "no-store" });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    staleTime: 10000,
    refetchInterval: 30000,
  });

  // Centralized calculations
  const calculations = useMemo(() => {
    const safeDaily = Array.isArray(dailyRevenue) ? dailyRevenue : [];

    // Basic totals
    const monthTotalRevenue = safeDaily.reduce((sum, d) => sum + (Number(d.revenue) || 0), 0);
    const monthTotalBookings = safeDaily.reduce((sum, d) => sum + (Number(d.bookings) || 0), 0);
    const monthRefundedCount = safeDaily.reduce((sum, d) => sum + (Number(d.refunded) || 0), 0);

    // Payment methods
    const cashAmount = paymentMethods?.cash || 0;
    const upiAmount = paymentMethods?.upi || 0;
    const totalPayments = cashAmount + upiAmount;
    const cashPercentage = totalPayments > 0 ? (cashAmount / totalPayments) * 100 : 0;
    const upiPercentage = totalPayments > 0 ? (upiAmount / totalPayments) * 100 : 0;

    // Revenue change calculation
    const firstHalf = safeDaily.slice(0, Math.floor(safeDaily.length / 2));
    const secondHalf = safeDaily.slice(Math.floor(safeDaily.length / 2));
    const firstHalfRevenue = firstHalf.reduce((s, d) => s + (Number(d.revenue) || 0), 0);
    const secondHalfRevenue = secondHalf.reduce((s, d) => s + (Number(d.revenue) || 0), 0);
    const revenueChange = firstHalfRevenue > 0 ? ((secondHalfRevenue - firstHalfRevenue) / firstHalfRevenue) * 100 : 0;

    // Average revenue per booking
    const avgRevenuePerBooking = monthTotalBookings > 0 ? monthTotalRevenue / monthTotalBookings : 0;

    const kpis: RevenueKPIs = {
      totalRevenue: monthTotalRevenue,
      totalBookings: monthTotalBookings,
      totalRefunds: monthRefundedCount,
      cashAmount,
      upiAmount,
      totalPayments,
      cashPercentage,
      upiPercentage,
      avgRevenuePerBooking,
      monthTotalRevenue,
      monthTotalBookings,
      monthRefundedCount,
      firstHalfRevenue,
      secondHalfRevenue,
      revenueChange
    };

    return {
      kpis,
      pieData: [
        { name: 'Cash', value: cashPercentage, amount: cashAmount },
        { name: 'UPI', value: upiPercentage, amount: upiAmount },
      ],
      dailyRevenueWithGoal: revenueProgress?.goal ? safeDaily.map((day: any) => {
        const daysInMonth = new Date(parseInt(currentMonth.split('-')[0]), parseInt(currentMonth.split('-')[1]), 0).getDate();
        const dailyGoalTarget = revenueProgress.goal.goalAmount / daysInMonth;
        return { ...day, goalTarget: dailyGoalTarget };
      }) : safeDaily
    };
  }, [dailyRevenue, paymentMethods, currentMonth, revenueProgress]);

  // Invalidate all related queries
  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["analytics"] });
    queryClient.invalidateQueries({ queryKey: ["revenue"] });
    queryClient.invalidateQueries({ queryKey: ["bookings"] });
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  };

  return {
    // Data
    dailyRevenue,
    paymentMethods,
    timeSlots,
    recentBookings,
    revenueProgress,

    // Calculations
    kpis: calculations.kpis,
    pieData: calculations.pieData,
    dailyRevenueWithGoal: calculations.dailyRevenueWithGoal,

    // Loading states
    isLoading: isDailyRevenueLoading || isPaymentMethodsLoading || isTimeSlotsLoading || isRecentBookingsLoading || isRevenueProgressLoading,

    // Errors
    errors: {
      dailyRevenue: dailyRevenueError,
      paymentMethods: paymentMethodsError,
      timeSlots: timeSlotsError,
      recentBookings: recentBookingsError
    },

    // Utilities
    invalidateAll,
    currentMonth,
    setMonth: (newMonth: string) => {
      // This will trigger re-queries with new month
      queryClient.invalidateQueries({ queryKey: ["analytics", "daily-revenue"] });
      queryClient.invalidateQueries({ queryKey: ["analytics", "payment-methods"] });
      queryClient.invalidateQueries({ queryKey: ["analytics", "time-slots"] });
      queryClient.invalidateQueries({ queryKey: ["revenue", "progress"] });
    }
  };
}