import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';

// Types
interface CashTransaction {
  id: string;
  amountCents: number;
  currency: string;
  transactionType: 'collected' | 'refund' | 'adjustment' | 'float' | 'manual';
  employeeId: string;
  bookingId?: string;
  paymentSource?: string;
  note?: string;
  reconciled: boolean;
  reconciledAt?: string;
  handinId?: string;
  createdAt: string;
}

interface EmployeeSummary {
  employeeId: string;
  totalCents: number;
  reconciledCents: number;
  unreconciledCents: number;
  transactionCount: number;
  unreconciledCount: number;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

interface CashData {
  date: string;
  totals: {
    totalCents: number;
    reconciledCents: number;
    unreconciledCents: number;
  };
  summaries: EmployeeSummary[];
  transactions: CashTransaction[];
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

interface CashHandin {
  id: string;
  employeeId: string;
  handinDate: string;
  reportedTotalCents: number;
  countedTotalCents: number;
  varianceCents: number;
  currency: string;
  status: 'pending' | 'approved' | 'reconciled';
  varianceReason?: string;
  processedBy?: string;
  processedAt?: string;
  createdAt: string;
}

// Convert cents to currency
export function fromCents(cents: number): number {
  return cents / 100;
}

// Convert currency to cents
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

// Format currency
export function formatCurrency(cents: number, currency: string = 'INR'): string {
  const amount = fromCents(cents);
  if (currency === 'INR') {
    return `₹${amount.toFixed(2)}`;
  }
  return `${currency} ${amount.toFixed(2)}`;
}

/**
 * Fetch cash data for a specific date
 */
export function useCashData(date?: string, filters?: {
  employeeId?: string;
  reconciled?: boolean;
  page?: number;
  limit?: number;
}) {
  return useQuery<CashData>({
    queryKey: ['cash', date, filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (date) params.append('date', date);
      if (filters?.employeeId) params.append('employeeId', filters.employeeId);
      if (filters?.reconciled !== undefined) params.append('reconciled', String(filters.reconciled));
      if (filters?.page) params.append('page', String(filters.page));
      if (filters?.limit) params.append('limit', String(filters.limit));
      
      const response = await fetch(`/api/cash?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch cash data');
      }
      return response.json();
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });
}

/**
 * Fetch employee-specific cash data
 */
export function useEmployeeCash(employeeId: string, date?: string) {
  return useQuery({
    queryKey: ['cash', 'employee', employeeId, date],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (date) params.append('date', date);
      
      const response = await fetch(`/api/cash/employee/${employeeId}?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch employee cash data');
      }
      return response.json();
    },
  });
}

/**
 * Create manual cash transaction
 */
export function useCreateManualTransaction() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: {
      date: string;
      amount: number;
      note: string;
      employeeId?: string;
    }) => {
      const response = await fetch('/api/cash/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create transaction');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cash'] });
    },
  });
}

/**
 * Create cash handin
 */
export function useCreateHandin() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: {
      employeeId: string;
      date: string;
      transactionIds: string[];
      actualAmountCents: number;
      note?: string;
    }) => {
      const response = await fetch('/api/cash/handin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create handin');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cash'] });
    },
  });
}

/**
 * Process handin (approve/reconcile)
 */
export function useProcessHandin() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: {
      handinId: string;
      status: 'approved' | 'reconciled';
    }) => {
      const response = await fetch(`/api/cash/handin/${data.handinId}/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: data.status }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to process handin');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cash'] });
    },
  });
}

/**
 * Create adjustment transaction
 */
export function useCreateAdjustment() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: {
      employeeId: string;
      date: string;
      amount: number;
      reason: string;
      adminNote?: string;
    }) => {
      const response = await fetch('/api/cash/adjustment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create adjustment');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cash'] });
    },
  });
}

/**
 * Create float transaction
 */
export function useCreateFloat() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: {
      date: string;
      amount: number;
      employeeId: string;
      note: string;
    }) => {
      const response = await fetch('/api/cash/float', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create float');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cash'] });
    },
  });
}

/**
 * Server-Sent Events hook for real-time cash updates
 */
export function useCashSSE(date?: string) {
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState<any>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (date) params.append('date', date);
    
    const eventSource = new EventSource(`/api/cash/sse?${params}`);
    
    eventSource.onopen = () => {
      setIsConnected(true);
      console.log('SSE connected');
    };
    
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setLastEvent(data);
        
        // Invalidate queries on updates
        if (['transaction_created', 'handin_created', 'handin_processed', 'adjustment_created', 'float_created'].includes(data.type)) {
          queryClient.invalidateQueries({ queryKey: ['cash'] });
        }
      } catch (error) {
        console.error('Failed to parse SSE message:', error);
      }
    };
    
    eventSource.onerror = () => {
      setIsConnected(false);
      console.error('SSE connection error');
      eventSource.close();
    };
    
    return () => {
      eventSource.close();
      setIsConnected(false);
    };
  }, [date, queryClient]);

  return { isConnected, lastEvent };
}

/**
 * Export cash data
 */
export async function exportCashData(
  startDate: string,
  endDate: string,
  format: 'csv' | 'json' = 'csv',
  employeeId?: string
) {
  const params = new URLSearchParams({
    startDate,
    endDate,
    format,
  });
  
  if (employeeId) {
    params.append('employeeId', employeeId);
  }
  
  const response = await fetch(`/api/cash/export?${params}`);
  
  if (!response.ok) {
    throw new Error('Failed to export cash data');
  }
  
  if (format === 'csv') {
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cash-export-${startDate}-${endDate}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } else {
    return response.json();
  }
}

// Export types
export type {
  CashTransaction,
  EmployeeSummary,
  CashData,
  CashHandin,
};

export type EmployeeCashSummary = EmployeeSummary;
