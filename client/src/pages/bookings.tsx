import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useRevenueData } from "@/hooks/useRevenueData";
import Layout from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BookingModal } from "@/components/booking-modal";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Plus, Calendar, Users, IndianRupee, Search, X, Edit, Phone, ChevronLeft, ChevronRight, Printer, RefreshCcw, ExternalLink, Trash, Lock } from "lucide-react";
import { ReviewModal } from '@/components/review-modal';
import { CDLPointsModal } from '@/components/cdl-points-modal';
import { CDLEditPointsModal } from '@/components/cdl-edit-points-modal';

export default function Bookings() {
    const { toast } = useToast();
    const { isAuthenticated, isLoading } = useAuth();
    const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingBooking, setEditingBooking] = useState<any>(null);
    const [reviewBooking, setReviewBooking] = useState<any>(null);
    const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
    const [cdlModalOpen, setCdlModalOpen] = useState(false);
    const [selectedBookingForCDL, setSelectedBookingForCDL] = useState<any>(null);
    const [cdlEditModalOpen, setCdlEditModalOpen] = useState(false);
    const [selectedBookingForCDLEdit, setSelectedBookingForCDLEdit] = useState<any>(null);
    const [togglingBookingId, setTogglingBookingId] = useState<string | null>(null);

    // Pagination states
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    // Filter states
    const [dateFilter, setDateFilter] = useState("");
    const [phoneFilter, setPhoneFilter] = useState("");
    const [bookingDateFilter, setBookingDateFilter] = useState("");
    const [repeatCountFilter, setRepeatCountFilter] = useState("");

    const [filteredBookings, setFilteredBookings] = useState<any[]>([]);

    // Date range filter states
    const [startDateFilter, setStartDateFilter] = useState("");
    const [endDateFilter, setEndDateFilter] = useState("");

    // Use centralized revenue data hook for invalidation
    const { invalidateAll } = useRevenueData();

    // Redirect to home if not authenticated
    useEffect(() => {
        if (!isLoading && !isAuthenticated) {
            toast({
                title: "Unauthorized",
                description: "You are logged out. Logging in again...",
                variant: "destructive",
            });
            setTimeout(() => {
                window.location.href = "/api/login";
            }, 500);
            return;
        }
    }, [isAuthenticated, isLoading, toast]);

    // Check URL parameters for actions
    useEffect(() => {
        // Check if the URL has an action parameter to open the booking modal
        const urlParams = new URLSearchParams(window.location.search);
        const action = urlParams.get('action');

        if (action === 'new') {
            setIsBookingModalOpen(true);
            // Remove the action parameter from URL to prevent reopening the modal on refresh
            const newUrl = window.location.pathname;
            window.history.replaceState({}, document.title, newUrl);
        }
    }, []);

    const { data, isLoading: isBookingsLoading, refetch, error: bookingsError } = useQuery({
        queryKey: ["/api/bookings", currentPage, pageSize, dateFilter, phoneFilter, bookingDateFilter, repeatCountFilter],
        queryFn: async () => {
            const params = new URLSearchParams({
                page: currentPage.toString(),
                pageSize: pageSize.toString(),
                ...(dateFilter && { dateFilter }),
                ...(phoneFilter && { phoneFilter }),
                ...(bookingDateFilter && { bookingDateFilter }),
                ...(repeatCountFilter && { repeatCountFilter })
            });
            const response = await fetch(`/api/bookings?${params}`, {
                cache: 'no-store',
                headers: {
                    'Cache-Control': 'no-cache',
                }
            });
            if (!response.ok) {
                throw new Error('Failed to fetch bookings');
            }
            const jsonData = await response.json();
            // Ensure visited is always a boolean
            if (jsonData.bookings && Array.isArray(jsonData.bookings)) {
                jsonData.bookings = jsonData.bookings.map((booking: any) => ({
                    ...booking,
                    visited: Boolean(booking.visited),
                }));
            }
            return jsonData;
        },
    });

    // Toggle visited status mutation
    const toggleVisitedMutation = useMutation({
        mutationFn: async ({ bookingId, visited }: { bookingId: string; visited: boolean }) => {
            try {
                const response = await apiRequest("PATCH", `/api/bookings/${bookingId}`, {
                    visited: visited,
                    isLocked: true, // Lock the booking when manually toggling visited
                });
                const data = await response.json();
                return data;
            } catch (error: any) {
                console.error("Error toggling visited status:", error);
                throw error;
            }
        },
        onSuccess: async (data, variables) => {
            setTogglingBookingId(null);

            // Optimistically update the cache immediately
            queryClient.setQueryData(
                ["/api/bookings", currentPage, pageSize, dateFilter, phoneFilter, bookingDateFilter, repeatCountFilter],
                (oldData: any) => {
                    if (!oldData || !oldData.bookings) return oldData;
                    return {
                        ...oldData,
                        bookings: oldData.bookings.map((booking: any) =>
                            booking.id === variables.bookingId
                                ? { ...booking, visited: Boolean(variables.visited) }
                                : booking
                        ),
                    };
                }
            );

            toast({
                title: "Success",
                description: `Visited status updated to ${variables.visited ? 'Yes' : 'No'}`,
            });

            // Invalidate and refetch to ensure we have the latest data
            await queryClient.invalidateQueries({ queryKey: ["/api/bookings"], refetchType: 'active' });
            invalidateAll();
            window.dispatchEvent(new Event("bookings:changed"));

            // Force a refetch with a small delay to ensure server has processed
            setTimeout(() => {
                refetch();
            }, 100);
        },
        onError: (error: Error) => {
            setTogglingBookingId(null);
            console.error("Toggle visited error:", error);
            toast({
                title: "Error",
                description: error.message || "Failed to update visited status",
                variant: "destructive",
            });
        },
    });

    // Toggle 18+ status mutation
    const toggle18PlusMutation = useMutation({
        mutationFn: async ({ bookingId, isEighteenPlus }: { bookingId: string; isEighteenPlus: boolean }) => {
            try {
                const response = await apiRequest("PATCH", `/api/bookings/${bookingId}`, {
                    isEighteenPlus: isEighteenPlus,
                    isLocked: true,
                });
                const data = await response.json();
                return data;
            } catch (error: any) {
                console.error("Error toggling 18+ status:", error);
                throw error;
            }
        },
        onSuccess: async (data, variables) => {
            // Optimistically update the cache
            queryClient.setQueryData(
                ["/api/bookings", currentPage, pageSize, dateFilter, phoneFilter, bookingDateFilter, repeatCountFilter],
                (oldData: any) => {
                    if (!oldData || !oldData.bookings) return oldData;
                    return {
                        ...oldData,
                        bookings: oldData.bookings.map((booking: any) =>
                            booking.id === variables.bookingId
                                ? { ...booking, isEighteenPlus: Boolean(variables.isEighteenPlus) }
                                : booking
                        ),
                    };
                }
            );

            toast({
                title: "Success",
                description: `18+ status updated to ${variables.isEighteenPlus ? 'Y' : 'N'}`,
            });

            await queryClient.invalidateQueries({ queryKey: ["/api/bookings"], refetchType: 'active' });
            invalidateAll();
            window.dispatchEvent(new Event("bookings:changed"));

            setTimeout(() => {
                refetch();
            }, 100);
        },
        onError: (error: Error) => {
            console.error("Toggle 18+ error:", error);
            toast({
                title: "Error",
                description: error.message || "Failed to update 18+ status",
                variant: "destructive",
            });
        },
    });

    // Edit booking mutation
    const editBookingMutation = useMutation({
        mutationFn: async (bookingData: any) => {
            // Validate total amount calculation
            const mainCash = bookingData.cashAmount || 0;
            const mainUpi = bookingData.upiAmount || 0;
            const snacksCash = bookingData.snacksCash || 0;
            const snacksUpi = bookingData.snacksUpi || 0;
            const totalAmount = bookingData.totalAmount || 0;

            const calculatedTotal = mainCash + mainUpi + snacksCash + snacksUpi;

            // Allow small floating point tolerance (0.01)
            if (Math.abs(calculatedTotal - totalAmount) > 0.01) {
                throw new Error(
                    `Total Amount mismatch! Expected: ₹${calculatedTotal.toFixed(2)}, but entered: ₹${totalAmount.toFixed(2)}. ` +
                    `Please ensure Total Amount = Cash Amount + UPI Amount + Snacks Cash + Snacks UPI.`
                );
            }

            // Combine snacks amounts with main amounts before sending to server
            // Set isLocked to true to prevent calendar sync from overwriting manual edits
            // Also set visited to true when locking (manually edited bookings are considered visited)
            // Remove visited from bookingData first to ensure we explicitly set it to true
            const { visited, ...bookingDataWithoutVisited } = bookingData;
            const updatedData = {
                ...bookingDataWithoutVisited,
                cashAmount: mainCash + snacksCash,
                upiAmount: mainUpi + snacksUpi,
                isLocked: true, // Lock the booking to prevent calendar sync from overwriting
                visited: true, // Set visited to true when booking is edited (customer has visited)
            };
            const response = await apiRequest("PATCH", `/api/bookings/${editingBooking.id}`, updatedData);
            return await response.json();
        },
        onSuccess: () => {
            toast({
                title: "Success",
                description: "Booking updated successfully",
            });
            // Invalidate all booking queries to ensure data is refreshed
            queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
            invalidateAll();

            // Emit event for dashboard to listen
            window.dispatchEvent(new Event("bookings:changed"));

            setIsEditModalOpen(false);
            setEditingBooking(null);
            refetch(); // Manually refetch to ensure UI updates immediately
        },
        onError: (error: Error) => {
            toast({
                title: "Validation Error",
                description: error.message || "Failed to update booking",
                variant: "destructive",
            });
        },
    });

    // Delete booking mutation
    const deleteBookingMutation = useMutation({
        mutationFn: async (bookingId: string) => {
            const res = await apiRequest("DELETE", `/api/bookings/${bookingId}`);
            return await res.json().catch(() => ({}));
        },
        onSuccess: () => {
            toast({ title: "Deleted", description: "Booking deleted successfully" });
            queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
            invalidateAll();
            try { window.dispatchEvent(new Event("bookings:changed")); } catch { }
            refetch();
        },
        onError: (error: Error) => {
            toast({ title: "Delete failed", description: error.message || "Could not delete booking", variant: "destructive" });
        },
    });

    // Calendar sync mutation
    const calendarSyncMutation = useMutation({
        mutationFn: async () => {
            const response = await apiRequest("POST", "/api/calendar/sync", {});
            return await response.json();
        },
        onSuccess: async (data) => {
            if (data.ok) {
                toast({
                    title: "Calendar Sync Complete",
                    description: `Scanned ${data.scanned || 0}, created ${data.created || 0}, updated ${data.updated || 0}`,
                });
                // Reset to first page to see newly created bookings
                setCurrentPage(1);
                // Invalidate all bookings queries (this marks them as stale and triggers refetch)
                await queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
                // Also invalidate the bookings query without /api prefix (used in useRevenueData)
                await queryClient.invalidateQueries({ queryKey: ["bookings"] });
                invalidateAll();
                // Explicitly refetch all bookings queries to ensure new data appears
                await queryClient.refetchQueries({ queryKey: ["/api/bookings"] });
            } else {
                toast({
                    title: "Calendar Sync Failed",
                    description: data.message || "Unknown error occurred",
                    variant: "destructive",
                });
            }
        },
        onError: (error: Error) => {
            toast({
                title: "Calendar Sync Error",
                description: error.message || "Failed to sync calendar",
                variant: "destructive",
            });
        },
    });



    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [dateFilter, phoneFilter, bookingDateFilter]);

    // Handle booking errors
    useEffect(() => {
        if (bookingsError && isUnauthorizedError(bookingsError)) {
            toast({
                title: "Unauthorized",
                description: "You are logged out. Logging in again...",
                variant: "destructive",
            });
            setTimeout(() => {
                window.location.href = "/api/login";
            }, 500);
        }
    }, [bookingsError, toast]);

    if (isLoading) {
        return (
            <div className="min-h-screen bg-rosae-black flex items-center justify-center">
                <div className="text-white text-lg">Loading...</div>
            </div>
        );
    }

    const formatCurrency = (value: number) => {
        return `₹${value.toLocaleString('en-IN')}`;
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-IN');
    };

    // Compute booking status considering refunds and payments
    const getBookingStatus = (booking: any) => {
        const total = Number(booking.totalAmount || 0);
        const paid = Number(booking.cashAmount || 0) + Number(booking.upiAmount || 0);
        const refundStatus = booking.refundStatus as string | undefined;
        const refundAmount = Number(booking.refundAmount || 0);

        // If total amount is 0, it's an Influencer booking
        if (total === 0) return 'influencer';

        if (refundStatus === 'approved' && refundAmount > 0) {
            if (refundAmount >= total - 0.01) return 'full_refund';
            return 'partial_refund';
        }
        if (refundStatus === 'pending') return 'refund_pending';

        if (paid >= total - 0.01) return 'full_payment';
        return 'partial_payment';
    };

    const getBookingStatusLabel = (status: string) => {
        switch (status) {
            case 'full_refund': return 'Full Refund';
            case 'partial_refund': return 'Partial Refund';
            case 'refund_pending': return 'Refund Pending';
            case 'full_payment': return 'FP'; // Full Payment
            case 'partial_payment': return 'PP'; // Partial Payment
            case 'influencer': return 'Influencer';
            default: return '—';
        }
    };

    const getBookingStatusClass = (status: string) => {
        switch (status) {
            case 'full_refund': return 'bg-red-600/20 text-red-400 border-red-600/30';
            case 'partial_refund': return 'bg-yellow-600/20 text-yellow-400 border-yellow-600/30';
            case 'refund_pending': return 'bg-orange-600/20 text-orange-400 border-orange-600/30';
            case 'full_payment': return 'bg-green-600/20 text-green-400 border-green-600/30';
            case 'partial_payment': return 'bg-yellow-600/20 text-yellow-400 border-yellow-600/30';
            case 'influencer': return 'bg-purple-600/20 text-purple-400 border-purple-600/30';
            default: return 'bg-gray-600/20 text-gray-300 border-gray-600/30';
        }
    };

    const handleEditBooking = (booking: any) => {
        setEditingBooking(booking);
        setIsEditModalOpen(true);
    };

    const handleCDLEditClick = (booking: any) => {
        setSelectedBookingForCDLEdit(booking);
        setCdlEditModalOpen(true);
    };

    const handleCDLClick = async (booking: any) => {
        if (!booking.cdlLinkId) {
            // No link exists, open modal to create
            setSelectedBookingForCDL(booking);
            setCdlModalOpen(true);
        } else {
            // Link exists, fetch the token and open in new tab
            try {
                const response = await apiRequest("GET", `/api/cdl/links/booking/${booking.id}`);
                const data = await response.json();

                // Always use the URL from backend to ensure correct protocol (HTTP/HTTPS)
                // Backend uses PUBLIC_BASE_URL which should match the actual deployment
                if (!data.url) {
                    throw new Error("CDL link URL not found in response");
                }

                const cdlLink = data.url;

                // Open in new tab
                window.open(cdlLink, "_blank");

                // Also copy to clipboard
                try {
                    await navigator.clipboard.writeText(cdlLink);
                    toast({
                        title: "CDL Link Opened & Copied",
                        description: cdlLink,
                    });
                } catch {
                    toast({
                        title: "CDL Link Opened",
                        description: cdlLink,
                    });
                }
            } catch (e: any) {
                toast({
                    title: "Error",
                    description: e?.message || "Failed to load CDL link",
                    variant: "destructive",
                });
            }
        }
    };



    const handlePageChange = (newPage: number) => {
        setCurrentPage(newPage);
    };

    // Export to Excel (CSV for now; can switch to xlsx later)
    const exportBookingsToExcel = async () => {
        try {
            // Fetch ALL filtered bookings, not just current page
            const params = new URLSearchParams({
                page: "1",
                pageSize: "10000", // Large number to get all records
                ...(dateFilter && { dateFilter }),
                ...(phoneFilter && { phoneFilter }),
                ...(bookingDateFilter && { bookingDateFilter }),
                ...(repeatCountFilter && { repeatCountFilter })
            });

            const response = await fetch(`/api/bookings?${params}`);
            if (!response.ok) throw new Error('Failed to fetch bookings');
            const allData = await response.json();
            const allBookings = allData?.bookings || [];

            // Apply date range filter if set
            let bookingsToExport = allBookings;
            if (startDateFilter && endDateFilter) {
                bookingsToExport = allBookings.filter((booking: any) => {
                    const bookingDate = new Date(booking.bookingDate);
                    const startDate = new Date(startDateFilter);
                    const endDate = new Date(endDateFilter);
                    return bookingDate >= startDate && bookingDate <= endDate;
                });
            }

            const headers = [
                'Date', 'Customer Name', 'Theatre', 'Time Slot', 'Guests', 'Phone', '18+', 'Visited', 'Repeat Count', 'Total Amount', 'Cash', 'UPI', 'Snacks Total', 'Snacks Cash', 'Snacks UPI', 'Created By', 'Status'
            ];

            const rows = bookingsToExport.map((b: any) => {
                const status = (() => {
                    const total = Number(b.totalAmount || 0);
                    const paid = Number(b.cashAmount || 0) + Number(b.upiAmount || 0);
                    const refundStatus = b.refundStatus as string | undefined;
                    const refundAmount = Number(b.refundAmount || 0);
                    if (total === 0) return 'Influencer';
                    if (refundStatus === 'approved' && refundAmount > 0) return refundAmount >= total - 0.01 ? 'Full Refund' : 'Partial Refund';
                    if (refundStatus === 'pending') return 'Refund Pending';
                    if (paid >= total - 0.01) return 'Full Payment';
                    return 'Partial Payment';
                })();

                return [
                    b.bookingDate,
                    b.customerName || 'N/A',
                    b.theatreName,
                    b.timeSlot,
                    b.guests,
                    b.phoneNumber || 'N/A',
                    b.isEighteenPlus ? 'Yes' : 'No',
                    b.visited ? 'Yes' : 'No',
                    b.repeatCount || 0,
                    Number(b.totalAmount || 0),
                    Number(b.cashAmount || 0),
                    Number(b.upiAmount || 0),
                    Number(b.snacksAmount || 0),
                    Number(b.snacksCash || 0),
                    Number(b.snacksUpi || 0),
                    (b.createdByName || b.createdByEmail || b.createdBy) ?? 'System',
                    status
                ];
            });

            const csv = [headers.join(','), ...rows.map((r: any) => r.map((v: any) => {
                const s = String(v ?? '');
                return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
            }).join(','))].join('\n');

            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            const dateRangeStr = startDateFilter && endDateFilter ? `-${startDateFilter}-to-${endDateFilter}` : '';
            a.download = `bookings${dateRangeStr}-${new Date().toISOString().slice(0, 10)}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            toast({
                title: "Export Complete",
                description: `Exported ${bookingsToExport.length} bookings to CSV`,
            });
        } catch (error) {
            console.error('Export error:', error);
            toast({
                title: "Export Failed",
                description: "Failed to export bookings",
                variant: "destructive"
            });
        }
    };

    const totalPages = data?.pagination?.totalPages || 0;
    const currentBookings = data?.bookings || [];

    // Print functionality
    const handlePrint = async () => {
        try {
            // Fetch ALL filtered bookings, not just current page
            const params = new URLSearchParams({
                page: "1",
                pageSize: "10000", // Large number to get all records
                ...(dateFilter && { dateFilter }),
                ...(phoneFilter && { phoneFilter }),
                ...(bookingDateFilter && { bookingDateFilter }),
                ...(repeatCountFilter && { repeatCountFilter })
            });

            const response = await fetch(`/api/bookings?${params}`);
            if (!response.ok) throw new Error('Failed to fetch bookings');
            const allData = await response.json();
            const allBookings = allData?.bookings || [];

            // Apply date range filter if set
            let bookingsToPrint = allBookings;
            if (startDateFilter && endDateFilter) {
                bookingsToPrint = allBookings.filter((booking: any) => {
                    const bookingDate = new Date(booking.bookingDate);
                    const startDate = new Date(startDateFilter);
                    const endDate = new Date(endDateFilter);
                    return bookingDate >= startDate && bookingDate <= endDate;
                });
            }

            // Create print content
            const printContent = `
        <html>
          <head>
            <title>ROSAE Theatre Bookings Report</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              h1 { color: #dc2626; text-align: center; margin-bottom: 20px; }
              .date-range { text-align: center; margin-bottom: 20px; color: #666; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background-color: #f2f2f2; font-weight: bold; }
              tr:nth-child(even) { background-color: #f9f9f9; }
              .status { padding: 2px 8px; border-radius: 4px; font-size: 12px; }
              .yes { background-color: #dcfce7; color: #166534; }
              .no { background-color: #fecaca; color: #991b1b; }
              .partial { background-color: #fef3c7; color: #92400e; }
              .payment-full { background-color: #dcfce7; color: #166534; }
              .payment-partial { background-color: #fef3c7; color: #92400e; }
              .refund-full { background-color: #fecaca; color: #991b1b; }
              .refund-partial { background-color: #fde68a; color: #92400e; }
              .refund-pending { background-color: #ffedd5; color: #9a3412; }
              .influencer { background-color: #e9d5ff; color: #6b21a8; }
              .footer { margin-top: 30px; text-align: center; color: #666; font-size: 12px; }
            </style>
          </head>
          <body>
            <h1>ROSAE Theatre Bookings Report</h1>
            ${startDateFilter && endDateFilter ?
                    `<div class="date-range">Date Range: ${formatDate(startDateFilter)} to ${formatDate(endDateFilter)}</div>` :
                    `<div class="date-range">All Bookings</div>`
                }
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer Name</th>
                  <th>Theatre</th>
                  <th>Time Slot</th>
                  <th>Guests</th>
                  <th>Phone</th>
                  <th>18+</th>
                  <th>Visited</th>
                  <th>Repeat Count</th>
                  <th>Total Amount</th>
                  <th>Cash</th>
                  <th>UPI</th>
                  <th>Snacks Total</th>
                  <th>Snacks Cash</th>
                  <th>Snacks UPI</th>
                  <th>Created By</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${bookingsToPrint.map((booking: any) => {
                    const total = Number(booking.totalAmount || 0);
                    const paid = Number(booking.cashAmount || 0) + Number(booking.upiAmount || 0);
                    const refundStatus = booking.refundStatus as string | undefined;
                    const refundAmount = Number(booking.refundAmount || 0);
                    let status = 'Partial Payment';
                    if (total === 0) {
                        status = 'Influencer';
                    } else if (refundStatus === 'approved' && refundAmount > 0) {
                        status = refundAmount >= total - 0.01 ? 'Full Refund' : 'Partial Refund';
                    } else if (refundStatus === 'pending') {
                        status = 'Refund Pending';
                    } else if (paid >= total - 0.01) {
                        status = 'Full Payment';
                    }
                    const statusClass = status === 'Influencer' ? 'influencer'
                        : status === 'Full Refund' ? 'refund-full'
                            : status === 'Partial Refund' ? 'refund-partial'
                                : status === 'Refund Pending' ? 'refund-pending'
                                    : status === 'Full Payment' ? 'payment-full'
                                        : 'payment-partial';
                    return `
                  <tr>
                    <td>${formatDate(booking.bookingDate)}</td>
                    <td>${booking.customerName || 'N/A'}</td>
                    <td>${booking.theatreName}</td>
                    <td>${booking.timeSlot}</td>
                    <td>${booking.guests}</td>
                    <td>${booking.phoneNumber || 'N/A'}</td>
                    <td><span class="status ${booking.isEighteenPlus ? 'yes' : 'no'}">${booking.isEighteenPlus ? 'Yes' : 'No'}</span></td>
                    <td><span class="status ${booking.visited ? 'yes' : 'no'}">${booking.visited ? 'Yes' : 'No'}</span></td>
                    <td>${booking.repeatCount || 0}</td>
                    <td>${formatCurrency(Number(booking.totalAmount))}</td>
                    <td>${formatCurrency(Number(booking.cashAmount))}</td>
                    <td>${formatCurrency(Number(booking.upiAmount))}</td>
                    <td>${formatCurrency(Number(booking.snacksAmount || 0))}</td>
                    <td>${formatCurrency(Number(booking.snacksCash || 0))}</td>
                    <td>${formatCurrency(Number(booking.snacksUpi || 0))}</td>
                    <td>${(booking.createdByName || booking.createdByEmail || booking.createdBy) ?? 'System'}</td>
                    <td><span class="status ${statusClass}">${status}</span></td>
                  </tr>`
                }).join('')}
              </tbody>
            </table>
            <div class="footer">
              Generated on ${new Date().toLocaleDateString('en-IN')} | Total Bookings: ${bookingsToPrint.length}
            </div>
          </body>
        </html>
      `;

            const printWindow = window.open('', '_blank');
            if (printWindow) {
                printWindow.document.write(printContent);
                printWindow.document.close();
                printWindow.focus();
                printWindow.print();
            } else {
                toast({
                    title: "Print Failed",
                    description: "Unable to open print window. Please check your browser's popup settings.",
                    variant: "destructive"
                });
            }
        } catch (error) {
            console.error('Print error:', error);
            toast({
                title: "Print Failed",
                description: "Failed to fetch bookings for printing",
                variant: "destructive"
            });
        }
    };

    return (
        <Layout>
            <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h2 className="text-2xl font-bold text-white" data-testid="text-page-title">All Bookings</h2>
                        <p className="text-gray-400">Manage and view all theatre bookings</p>
                    </div>
                    <div className="flex items-center gap-2">
                        {/* Today Button */}
                        <Button
                            variant="outline"
                            onClick={() => {
                                const today = new Date().toISOString().split('T')[0];
                                setBookingDateFilter(today);
                            }}
                            className="border-blue-600/50 text-blue-300 hover:bg-blue-600/20"
                        >
                            Today
                        </Button>
                        {/* Import */}
                        <Button
                            variant="outline"
                            onClick={() => document.getElementById('import-file-input-top')?.click()}
                            className="border-emerald-600/50 text-emerald-300 hover:bg-emerald-600/20"
                        >
                            Import
                        </Button>
                        <input
                            id="import-file-input-top"
                            type="file"
                            accept=".xlsx,.xls,.csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                            className="hidden"
                            onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                try {
                                    const text = await file.text();
                                    const [headerLine, ...lines] = text.split(/\r?\n/).filter(Boolean);
                                    const headers = headerLine.split(',').map(h => h.trim());
                                    const rows = lines.map(line => {
                                        const cols = line.split(',');
                                        const rec: any = {};
                                        headers.forEach((h, i) => rec[h] = cols[i]);
                                        return rec;
                                    });
                                    const pick = (obj: any, keys: string[]) => {
                                        for (const k of keys) {
                                            if (k in obj) {
                                                const val = String(obj[k] ?? '').trim();
                                                if (val && val.toLowerCase() !== 'n/a' && val !== '-') return val;
                                            }
                                        }
                                        return '';
                                    };

                                    const toNumber = (v: any) => {
                                        const n = Number(String(v ?? '').replace(/[^0-9.\-]/g, ''));
                                        return isNaN(n) ? 0 : n;
                                    };

                                    const toBool = (v: any) => {
                                        const s = String(v ?? '').trim().toLowerCase();
                                        return s === 'true' || s === 'yes' || s === 'y' || s === '1';
                                    };

                                    const mapped = rows.map((r: any) => {
                                        const theatreName = pick(r, ['theatreName', 'Theatre', 'theatre', 'Theater']);
                                        const timeSlot = pick(r, ['timeSlot', 'TimeSlot', 'Time Slot', 'slot', 'Slot']);
                                        const guests = toNumber(pick(r, ['guests', 'Guests', 'Guest']));
                                        let customerName = pick(r, ['customerName', 'CustomerName', 'Customer Name', 'name', 'Name']);
                                        const phoneRaw = pick(r, ['phoneNumber', 'Phone', 'phone', 'PhoneNumber']);
                                        const phoneNumber = phoneRaw ? phoneRaw.replace(/[^0-9+]/g, '') : '';
                                        const totalAmount = toNumber(pick(r, ['totalAmount', 'Total', 'Total Amount', 'Amount']));
                                        const cashAmount = toNumber(pick(r, ['cashAmount', 'Cash', 'cash']));
                                        const upiAmount = toNumber(pick(r, ['upiAmount', 'UPI', 'upi']));
                                        const snacksAmount = toNumber(pick(r, ['snacksAmount', 'Snacks', 'snacks']));
                                        const snacksCash = toNumber(pick(r, ['snacksCash', 'Snacks Cash']));
                                        const snacksUpi = toNumber(pick(r, ['snacksUpi', 'Snacks UPI']));
                                        const bookingDate = pick(r, ['bookingDate', 'Date', 'date']);
                                        const isEighteenPlus = toBool(pick(r, ['isEighteenPlus', '18+', '18Plus']));
                                        const repeatCount = toNumber(pick(r, ['repeatCount', 'Repeat Count']));

                                        // Only set to Walk-in if truly empty
                                        if (!customerName || customerName.toLowerCase() === 'n/a') {
                                            customerName = 'Walk-in';
                                        }

                                        return {
                                            theatreName,
                                            timeSlot,
                                            guests: guests > 0 ? guests : 1,
                                            customerName,
                                            phoneNumber: phoneNumber || undefined,
                                            totalAmount,
                                            cashAmount,
                                            upiAmount,
                                            snacksAmount,
                                            snacksCash,
                                            snacksUpi,
                                            bookingDate,
                                            isEighteenPlus,
                                            repeatCount,
                                        };
                                    });

                                    let createdCount = 0;
                                    let updatedCount = 0;

                                    for (let index = 0; index < mapped.length; index++) {
                                        const m = mapped[index];
                                        try {
                                            const response = await apiRequest('POST', '/api/bookings/upsert', m);
                                            const result = await response.json();
                                            if (result.action === 'created') {
                                                createdCount++;
                                            } else if (result.action === 'updated') {
                                                updatedCount++;
                                            }
                                        } catch (error: any) {
                                            const rowNumber = index + 2; // +2 because we skip header row and arrays are 0-indexed
                                            throw new Error(`Row ${rowNumber}: ${error.message}`);
                                        }
                                    }

                                    toast({
                                        title: 'Import complete',
                                        description: `${createdCount} bookings created, ${updatedCount} bookings updated`
                                    });
                                    queryClient.invalidateQueries({ queryKey: ['/api/bookings'] });
                                    invalidateAll();
                                    refetch();
                                } catch (err: any) {
                                    toast({ title: 'Import error', description: err?.message || 'Failed to import file', variant: 'destructive' });
                                } finally {
                                    e.currentTarget.value = '';
                                }
                            }}
                        />

                        {/* Export */}
                        <Button
                            variant="outline"
                            onClick={() => exportBookingsToExcel()}
                            className="border-blue-600/50 text-blue-300 hover:bg-blue-600/20"
                        >
                            Export
                        </Button>

                        {/* Sync from Calendar */}
                        <Button
                            variant="outline"
                            onClick={() => calendarSyncMutation.mutate()}
                            disabled={calendarSyncMutation.isPending}
                            className="border-purple-600/50 text-purple-300 hover:bg-purple-600/20 disabled:opacity-50"
                            data-testid="button-sync-calendar"
                        >
                            <RefreshCcw className={`mr-2 w-4 h-4 ${calendarSyncMutation.isPending ? 'animate-spin' : ''}`} />
                            {calendarSyncMutation.isPending ? 'Syncing...' : 'Sync from Calendar'}
                        </Button>

                        {/* New Booking */}
                        <Button
                            onClick={() => setIsBookingModalOpen(true)}
                            className="bg-rosae-red hover:bg-rosae-dark-red px-6 py-2"
                            data-testid="button-new-booking"
                        >
                            <Plus className="mr-2 w-4 h-4" />
                            New Booking
                        </Button>
                    </div>
                </div>

                {/* Filters */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    {(dateFilter || phoneFilter || bookingDateFilter || repeatCountFilter || startDateFilter || endDateFilter) && (
                        <div className="col-span-full flex justify-between items-center">
                            <Button
                                onClick={handlePrint}
                                className="bg-rosae-red hover:bg-rosae-dark-red px-6 py-2"
                                data-testid="button-print-bookings"
                            >
                                <Printer className="mr-2 w-4 h-4" />
                                Print Bookings
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setDateFilter("");
                                    setPhoneFilter("");
                                    setBookingDateFilter("");
                                    setRepeatCountFilter("");
                                    setTimeSlotFilter("");
                                    setStartDateFilter("");
                                    setEndDateFilter("");
                                }}
                                className="border-gray-600 text-gray-300 hover:bg-gray-700"
                                data-testid="button-clear-all-filters"
                            >
                                Clear All Filters
                            </Button>
                        </div>
                    )}
                    <div className="relative">
                        <Input
                            type="date"
                            placeholder="Filter by date"
                            className="bg-gray-800 border-gray-600 text-white pr-10"
                            value={dateFilter}
                            onChange={(e) => setDateFilter(e.target.value)}
                            data-testid="input-date-filter"
                        />
                        {dateFilter && (
                            <button
                                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                                onClick={() => setDateFilter("")}
                                data-testid="button-clear-date-filter"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                        <span className="text-xs text-gray-400 mt-1 block">Filter by created date</span>
                    </div>

                    <div className="relative">
                        <Input
                            type="text"
                            placeholder="Filter by phone number"
                            className="bg-gray-800 border-gray-600 text-white pr-10"
                            value={phoneFilter}
                            onChange={(e) => setPhoneFilter(e.target.value)}
                            data-testid="input-phone-filter"
                        />
                        {phoneFilter && (
                            <button
                                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                                onClick={() => setPhoneFilter("")}
                                data-testid="button-clear-phone-filter"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                        <span className="text-xs text-gray-400 mt-1 block">Filter by phone number</span>
                    </div>

                    <div className="relative">
                        <Input
                            type="date"
                            placeholder="Filter by booking date"
                            className="bg-gray-800 border-gray-600 text-white pr-10"
                            value={bookingDateFilter}
                            onChange={(e) => setBookingDateFilter(e.target.value)}
                            data-testid="input-booking-date-filter"
                        />
                        {bookingDateFilter && (
                            <button
                                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                                onClick={() => setBookingDateFilter("")}
                                data-testid="button-clear-booking-date-filter"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                        <span className="text-xs text-gray-400 mt-1 block">Filter by booking date</span>
                    </div>

                    <div className="relative">
                        <Input
                            type="number"
                            placeholder="Filter by repeat count"
                            className="bg-gray-800 border-gray-600 text-white pr-10"
                            value={repeatCountFilter}
                            onChange={(e) => setRepeatCountFilter(e.target.value)}
                            data-testid="input-repeat-count-filter"
                        />
                        {repeatCountFilter && (
                            <button
                                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                                onClick={() => setRepeatCountFilter("")}
                                data-testid="button-clear-repeat-count-filter"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                        <span className="text-xs text-gray-400 mt-1 block">Filter by repeat count</span>
                    </div>



                    {/* Date range filters row */}
                    <div className="col-span-full grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="relative">
                            <Input
                                type="date"
                                placeholder="Start date"
                                className="bg-gray-800 border-gray-600 text-white pr-10"
                                value={startDateFilter}
                                onChange={(e) => setStartDateFilter(e.target.value)}
                                data-testid="input-start-date-filter"
                            />
                            {startDateFilter && (
                                <button
                                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                                    onClick={() => setStartDateFilter("")}
                                    data-testid="button-clear-start-date-filter"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                            <span className="text-xs text-gray-400 mt-1 block">Date range start</span>
                        </div>

                        <div className="relative">
                            <Input
                                type="date"
                                placeholder="End date"
                                className="bg-gray-800 border-gray-600 text-white pr-10"
                                value={endDateFilter}
                                onChange={(e) => setEndDateFilter(e.target.value)}
                                data-testid="input-end-date-filter"
                            />
                            {endDateFilter && (
                                <button
                                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                                    onClick={() => setEndDateFilter("")}
                                    data-testid="button-clear-end-date-filter"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                            <span className="text-xs text-gray-400 mt-1 block">Date range end</span>
                        </div>
                    </div>
                </div>

                <Card className="bg-rosae-dark-gray border-gray-600">
                    <CardContent className="p-6">
                        {isBookingsLoading ? (
                            <div className="flex items-center justify-center h-64 text-gray-400">
                                Loading bookings...
                            </div>
                        ) : currentBookings && currentBookings.length > 0 ? (
                            <div className="space-y-6">
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="text-left text-gray-400 text-sm border-b border-gray-600">
                                                <th className="pb-3">Date</th>
                                                <th className="pb-3">Customer Name</th>
                                                <th className="pb-3">Theatre</th>
                                                <th className="pb-3">Time Slot</th>
                                                <th className="pb-3">Guests</th>
                                                <th className="pb-3">Phone</th>
                                                <th className="pb-3">18+</th>
                                                <th className="pb-3">Visited</th>
                                                <th className="pb-3">Repeat</th>
                                                <th className="pb-3">Total Amount</th>
                                                <th className="pb-3">Cash</th>
                                                <th className="pb-3">UPI</th>
                                                <th className="pb-3">Created By</th>
                                                <th className="pb-3">Payment Status</th>
                                                <th className="pb-3">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="text-white">
                                            {currentBookings.map((booking: any) => {
                                                const status = getBookingStatus(booking);
                                                return (
                                                    <tr key={booking.id} className="border-b border-gray-700 hover:bg-gray-800/30 transition-colors" data-testid={`row-booking-${booking.id}`}>
                                                        <td className="py-4">
                                                            <div className="flex items-center">
                                                                <Calendar className="w-4 h-4 text-gray-400 mr-2" />
                                                                <span className="text-sm">{formatDate(booking.bookingDate)}</span>
                                                            </div>
                                                        </td>
                                                        <td className="py-4 font-medium">
                                                            <div className="flex items-center gap-2">
                                                                {(() => { const name = booking.customerName || 'N/A'; const idx = name.toLowerCase().indexOf('paid'); return idx > 0 ? name.slice(0, idx).trim() : name; })()}
                                                                {booking.isLocked && (
                                                                    <TooltipProvider>
                                                                        <Tooltip>
                                                                            <TooltipTrigger>
                                                                                <Lock className="w-4 h-4 text-yellow-500" />
                                                                            </TooltipTrigger>
                                                                            <TooltipContent>
                                                                                <p>This booking is locked and won't be updated by calendar sync</p>
                                                                            </TooltipContent>
                                                                        </Tooltip>
                                                                    </TooltipProvider>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="py-4 font-medium">{booking.theatreName}</td>
                                                        <td className="py-4 text-gray-300 text-sm">{booking.timeSlot}</td>
                                                        <td className="py-4">
                                                            <div className="flex items-center">
                                                                <Users className="w-4 h-4 text-gray-400 mr-2" />
                                                                <span className="font-medium">{booking.guests}</span>
                                                            </div>
                                                        </td>
                                                        <td className="py-4">
                                                            <span className="text-sm">{booking.phoneNumber || 'N/A'}</span>
                                                        </td>
                                                        <td className="py-4">
                                                            <Badge
                                                                className={`cursor-pointer transition-all hover:opacity-80 select-none ${booking.isEighteenPlus
                                                                    ? 'bg-green-600/20 text-green-400 border-green-600/30 hover:bg-green-600/30'
                                                                    : 'bg-red-600/20 text-red-400 border-red-600/30 hover:bg-red-600/30'
                                                                    }`}
                                                                onClick={(e) => {
                                                                    e.preventDefault();
                                                                    e.stopPropagation();
                                                                    if (!toggle18PlusMutation.isPending) {
                                                                        const currentValue = Boolean(booking.isEighteenPlus);
                                                                        const newValue = !currentValue;
                                                                        toggle18PlusMutation.mutate({
                                                                            bookingId: booking.id,
                                                                            isEighteenPlus: newValue,
                                                                        });
                                                                    }
                                                                }}
                                                                title="Click to toggle 18+ status"
                                                            >
                                                                {toggle18PlusMutation.isPending ? '...' : (booking.isEighteenPlus ? 'Y' : 'N')}
                                                            </Badge>
                                                        </td>
                                                        <td className="py-4">
                                                            <Badge
                                                                className={`cursor-pointer transition-all hover:opacity-80 select-none ${Boolean(booking.visited)
                                                                    ? 'bg-green-600/20 text-green-400 border-green-600/30 hover:bg-green-600/30'
                                                                    : 'bg-yellow-600/20 text-yellow-400 border-yellow-600/30 hover:bg-yellow-600/30'
                                                                    }`}
                                                                onClick={(e) => {
                                                                    e.preventDefault();
                                                                    e.stopPropagation();
                                                                    if (!toggleVisitedMutation.isPending && togglingBookingId !== booking.id) {
                                                                        const currentVisited = Boolean(booking.visited);
                                                                        const newVisitedStatus = !currentVisited;
                                                                        console.log('Toggling visited status:', { bookingId: booking.id, current: currentVisited, new: newVisitedStatus, rawValue: booking.visited });
                                                                        setTogglingBookingId(booking.id);
                                                                        toggleVisitedMutation.mutate({
                                                                            bookingId: booking.id,
                                                                            visited: newVisitedStatus,
                                                                        });
                                                                    }
                                                                }}
                                                                title="Click to toggle visited status"
                                                            >
                                                                {togglingBookingId === booking.id ? '...' : (Boolean(booking.visited) ? 'Yes' : 'No')}
                                                            </Badge>
                                                        </td>
                                                        <td className="py-4">
                                                            <Badge className='bg-blue-600/20 text-blue-400 border-blue-600/30'>
                                                                {booking.repeatCount || 0}
                                                            </Badge>
                                                        </td>
                                                        <td className="py-4 font-semibold">
                                                            <div className="flex items-center">
                                                                <span className="text-lg">{formatCurrency(Number(booking.totalAmount))}</span>
                                                            </div>
                                                        </td>
                                                        <td className="py-4 text-green-400 font-medium">{formatCurrency(Number(booking.cashAmount))}</td>
                                                        <td className="py-4 text-purple-400 font-medium">{formatCurrency(Number(booking.upiAmount))}</td>
                                                        <td className="py-4 text-sm text-gray-300">
                                                            {(() => {
                                                                const creator = booking.createdByName || booking.createdByEmail || booking.createdBy;
                                                                // If created via webhook/calendar, createdBy is null -> show System
                                                                return creator ? creator : 'System';
                                                            })()}
                                                        </td>
                                                        <td className="py-4">
                                                            <TooltipProvider>
                                                                <Tooltip>
                                                                    <TooltipTrigger asChild>
                                                                        <Badge className={getBookingStatusClass(status)}>
                                                                            {getBookingStatusLabel(status)}
                                                                        </Badge>
                                                                    </TooltipTrigger>
                                                                    <TooltipContent>
                                                                        <span>{status === 'partial_payment' ? 'Partial Payment' : status === 'full_payment' ? 'Full Payment' : getBookingStatusLabel(status)}</span>
                                                                    </TooltipContent>
                                                                </Tooltip>
                                                            </TooltipProvider>
                                                        </td>
                                                        <td className="py-4">
                                                            <div className="flex space-x-2">
                                                                {(booking.repeatCount || 0) > 0 ? (
                                                                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border border-orange-600/40 bg-orange-500/10 text-orange-300 shadow-sm">
                                                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5"><path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12Zm13.36-1.814a.75.75 0 1 0-1.22-.872l-3.236 4.528L9.53 12.53a.75.75 0 0 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.154-.114l3.736-5.54Z" clipRule="evenodd" /></svg>
                                                                        Previously Review Submitted
                                                                    </span>
                                                                ) : !booking.reviewFlag ? (
                                                                    <>
                                                                        {/* CRL button with tooltip */}
                                                                        <TooltipProvider>
                                                                            <Tooltip>
                                                                                <TooltipTrigger asChild>
                                                                                    <Button
                                                                                        size="sm"
                                                                                        variant="outline"
                                                                                        onClick={async () => {
                                                                                            try {
                                                                                                const res = await fetch('/api/reviews/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingId: booking.id }) });
                                                                                                const data = await res.json();
                                                                                                if (!res.ok) throw new Error(data.message || 'Failed to create review link');
                                                                                                const base = window.location.origin;
                                                                                                const tokenLink = `${base}/reviews?token=${encodeURIComponent(data.token)}`;
                                                                                                await navigator.clipboard.writeText(tokenLink);
                                                                                                alert('Review link copied to clipboard.');
                                                                                            } catch (e: any) {
                                                                                                alert(e?.message || 'Failed to copy review link');
                                                                                            }
                                                                                        }}
                                                                                        className="border-sky-600/40 text-sky-300 hover:bg-sky-600/15 hover:text-sky-200 gap-2"
                                                                                        data-testid={`button-review-copy-${booking.id}`}
                                                                                    >
                                                                                        <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='currentColor' className='w-4 h-4'><path d='M7.5 3.75A3.75 3.75 0 0 0 3.75 7.5v8.25a3.75 3.75 0 0 0 3.75 3.75h8.25a3.75 3.75 0 0 0 3.75-3.75V7.5a3.75 3.75 0 0 0-3.75-3.75H7.5Z' /><path d='M7.5 7.5A3.75 3.75 0 0 1 11.25 3.75H18a.75.75 0 0 1 0 1.5h-6.75A2.25 2.25 0 0 0 9 7.5V14.25a.75.75 0 0 1-1.5 0V7.5Z' /></svg>
                                                                                        CRL
                                                                                    </Button>
                                                                                </TooltipTrigger>
                                                                                <TooltipContent>
                                                                                    Copy Review Link
                                                                                </TooltipContent>
                                                                            </Tooltip>
                                                                        </TooltipProvider>

                                                                        {/* CWL button with tooltip */}
                                                                        <TooltipProvider>
                                                                            <Tooltip>
                                                                                <TooltipTrigger asChild>
                                                                                    <Button
                                                                                        size="sm"
                                                                                        variant="outline"
                                                                                        onClick={async () => {
                                                                                            try {
                                                                                                const res = await fetch('/api/reviews/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingId: booking.id }) });
                                                                                                const data = await res.json();
                                                                                                if (!res.ok) throw new Error(data.message || 'Failed to create review link');
                                                                                                const base = window.location.origin;
                                                                                                const tokenLink = `${base}/reviews?token=${encodeURIComponent(data.token)}`;
                                                                                                const message = `Hi ${booking.customerName || ''}, please leave a review here: ${tokenLink}`.trim();
                                                                                                const phone = (booking.phoneNumber || '').replace(/\D/g, '');
                                                                                                const wa = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}` : `https://wa.me/?text=${encodeURIComponent(message)}`;
                                                                                                await navigator.clipboard.writeText(wa);
                                                                                                alert('WhatsApp link copied to clipboard. You can paste it in WhatsApp now.');
                                                                                            } catch (e: any) {
                                                                                                alert(e?.message || 'Failed to copy WhatsApp link');
                                                                                            }
                                                                                        }}
                                                                                        className="border-emerald-600/40 text-emerald-300 hover:bg-emerald-600/15 hover:text-emerald-200 gap-2"
                                                                                        data-testid={`button-review-wa-${booking.id}`}
                                                                                    >
                                                                                        <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='currentColor' className='w-4 h-4'><path d='M12 2.25c-5.385 0-9.75 4.365-9.75 9.75 0 1.694.438 3.286 1.208 4.677L2.25 21.75l5.25-1.208A9.708 9.708 0 0 0 12 21.75c5.385 0 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25Zm4.19 13.352c-.213.6-1.253 1.14-1.75 1.197-.474.055-1.105.078-1.783-.109-.412-.111-.943-.304-1.626-.593-2.86-1.231-4.71-4.098-4.852-4.291-.141-.194-1.16-1.545-1.16-2.947 0-1.402.73-2.089.99-2.379.26-.29.566-.363.754-.363.188 0 .377.002.542.01.175.01.41-.066.642.49.213.529.727 1.832.792 1.964.065.132.108.289.02.464-.085.175-.129.289-.254.445-.129.152-.273.34-.39.457-.13.132-.265.274-.115.537.149.263.664 1.09 1.43 1.766.984.872 1.816 1.144 2.079 1.273.263.129.418.111.576-.066.158-.175.66-.77.837-1.035.175-.263.35-.219.586-.132.234.087 1.48.695 1.734.82.254.126.421.188.484.29.065.1.065.597-.148 1.197Z' /></svg>
                                                                                        CWL
                                                                                    </Button>
                                                                                </TooltipTrigger>
                                                                                <TooltipContent>
                                                                                    Copy WhatsApp Link
                                                                                </TooltipContent>
                                                                            </Tooltip>
                                                                        </TooltipProvider>
                                                                    </>
                                                                ) : (
                                                                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border border-green-600/40 bg-green-500/10 text-green-300 shadow-sm">
                                                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5"><path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12Zm13.36-1.814a.75.75 0 1 0-1.22-.872l-3.236 4.528L9.53 12.53a.75.75 0 0 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.154-.114l3.736-5.54Z" clipRule="evenodd" /></svg>
                                                                        Review submitted
                                                                    </span>
                                                                )}

                                                                {/* CDL button */}
                                                                {!booking.cdlLinkId ? (
                                                                    <TooltipProvider>
                                                                        <Tooltip>
                                                                            <TooltipTrigger asChild>
                                                                                <Button
                                                                                    size="sm"
                                                                                    variant="outline"
                                                                                    onClick={() => handleCDLClick(booking)}
                                                                                    className="border-purple-600/40 text-purple-300 hover:bg-purple-600/15 hover:text-purple-200"
                                                                                    data-testid={`button-cdl-${booking.id}`}
                                                                                >
                                                                                    CDL
                                                                                </Button>
                                                                            </TooltipTrigger>
                                                                            <TooltipContent>
                                                                                Create CDL Link
                                                                            </TooltipContent>
                                                                        </Tooltip>
                                                                    </TooltipProvider>
                                                                ) : booking.cdlCompleted ? (
                                                                    <TooltipProvider>
                                                                        <Tooltip>
                                                                            <TooltipTrigger asChild>
                                                                                <Button
                                                                                    size="sm"
                                                                                    variant="outline"
                                                                                    onClick={() => handleCDLClick(booking)}
                                                                                    className="border-green-600/40 text-green-300 hover:bg-green-600/15 hover:text-green-200"
                                                                                    data-testid={`button-cdl-completed-${booking.id}`}
                                                                                >
                                                                                    CDL✓
                                                                                </Button>
                                                                            </TooltipTrigger>
                                                                            <TooltipContent>
                                                                                CDL Completed - Click to view link
                                                                            </TooltipContent>
                                                                        </Tooltip>
                                                                    </TooltipProvider>
                                                                ) : (
                                                                    <TooltipProvider>
                                                                        <Tooltip>
                                                                            <TooltipTrigger asChild>
                                                                                <Button
                                                                                    size="sm"
                                                                                    variant="outline"
                                                                                    onClick={() => handleCDLClick(booking)}
                                                                                    className="border-yellow-600/40 text-yellow-300 hover:bg-yellow-600/15 hover:text-yellow-200 gap-1"
                                                                                    data-testid={`button-cdl-pending-${booking.id}`}
                                                                                >
                                                                                    CDL<ExternalLink className="w-3 h-3" />
                                                                                </Button>
                                                                            </TooltipTrigger>
                                                                            <TooltipContent>
                                                                                CDL Link Created - Click to copy
                                                                            </TooltipContent>
                                                                        </Tooltip>
                                                                    </TooltipProvider>
                                                                )}

                                                                {/* EDL button */}
                                                                {booking.cdlLinkId && (
                                                                    <TooltipProvider>
                                                                        <Tooltip>
                                                                            <TooltipTrigger asChild>
                                                                                <Button
                                                                                    size="sm"
                                                                                    variant="outline"
                                                                                    onClick={() => handleCDLEditClick(booking)}
                                                                                    className="border-pink-600/40 text-pink-300 hover:bg-pink-600/15 hover:text-pink-200"
                                                                                    data-testid={`button-edl-${booking.id}`}
                                                                                >
                                                                                    EDL
                                                                                </Button>
                                                                            </TooltipTrigger>
                                                                            <TooltipContent>
                                                                                Edit CDL Points
                                                                            </TooltipContent>
                                                                        </Tooltip>
                                                                    </TooltipProvider>
                                                                )}

                                                                <TooltipProvider>
                                                                    <Tooltip>
                                                                        <TooltipTrigger asChild>
                                                                            <Button
                                                                                size="sm"
                                                                                variant="outline"
                                                                                onClick={() => {
                                                                                    if (booking.phoneNumber) {
                                                                                        const params = new URLSearchParams({
                                                                                            phone: booking.phoneNumber,
                                                                                        });
                                                                                        if (booking.bookingDate) {
                                                                                            params.append('bookingDate', booking.bookingDate);
                                                                                        }
                                                                                        if (booking.timeSlot) {
                                                                                            params.append('timeSlot', booking.timeSlot);
                                                                                        }
                                                                                        window.location.href = `/crm?${params.toString()}`;
                                                                                    } else {
                                                                                        toast({
                                                                                            title: "No phone number",
                                                                                            description: "This booking doesn't have a phone number. Please add one to use CRM.",
                                                                                            variant: "destructive",
                                                                                        });
                                                                                    }
                                                                                }}
                                                                                className="border-purple-600/50 text-purple-400 hover:bg-purple-600/20"
                                                                                data-testid={`button-crm-${booking.id}`}
                                                                            >
                                                                                CRM
                                                                            </Button>
                                                                        </TooltipTrigger>
                                                                        <TooltipContent>
                                                                            View Customer Details in CRM
                                                                        </TooltipContent>
                                                                    </Tooltip>
                                                                </TooltipProvider>
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() => {
                                                                        try {
                                                                            // Ensure all required fields have default values and are proper types
                                                                            const bookingData = {
                                                                                ...booking,
                                                                                guests: Number(booking.guests) || 1,
                                                                                totalAmount: Number(booking.totalAmount) || 0,
                                                                                cashAmount: Number(booking.cashAmount) || 0,
                                                                                upiAmount: Number(booking.upiAmount) || 0,
                                                                                snacksAmount: Number(booking.snacksAmount) || 0,
                                                                                snacksCash: Number(booking.snacksCash) || 0,
                                                                                snacksUpi: Number(booking.snacksUpi) || 0,
                                                                                customerName: String(booking.customerName || ''),
                                                                                theatreName: String(booking.theatreName || ''),
                                                                                timeSlot: String(booking.timeSlot || ''),
                                                                                bookingDate: String(booking.bookingDate || ''),
                                                                                phoneNumber: String(booking.phoneNumber || booking.phone || ''),
                                                                            };
                                                                            setEditingBooking(bookingData);
                                                                            setIsEditModalOpen(true);
                                                                        } catch (error) {
                                                                            console.error('Error opening edit modal:', error);
                                                                            toast({
                                                                                title: "Error",
                                                                                description: "Failed to open edit modal. Please try again.",
                                                                                variant: "destructive",
                                                                            });
                                                                        }
                                                                    }}
                                                                    className="border-blue-600/50 text-blue-400 hover:bg-blue-600/20"
                                                                    data-testid={`button-edit-${booking.id}`}
                                                                >
                                                                    <Edit className="w-4 h-4" />
                                                                </Button>
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() => {
                                                                        if (deleteBookingMutation.isPending) return;
                                                                        const ok = window.confirm("Delete this booking? This action cannot be undone.");
                                                                        if (ok) deleteBookingMutation.mutate(booking.id);
                                                                    }}
                                                                    className="border-red-600/50 text-red-400 hover:bg-red-600/20 disabled:opacity-50"
                                                                    data-testid={`button-delete-${booking.id}`}
                                                                    disabled={deleteBookingMutation.isPending}
                                                                >
                                                                    <Trash className="w-4 h-4" />
                                                                </Button>

                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Pagination Controls */}
                                {totalPages > 0 && (
                                    <div className="flex flex-col gap-3 items-stretch justify-between py-4">
                                        <div className="flex items-center justify-between">
                                            <div className="text-sm text-gray-400">
                                                Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, data?.pagination?.total || 0)} of {data?.pagination?.total || 0} bookings
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm text-gray-400">Per page:</span>
                                                <select
                                                    value={pageSize}
                                                    onChange={(e) => { const v = Number(e.target.value) || 10; setPageSize(v); handlePageChange(1); }}
                                                    className="bg-gray-800 border border-gray-600 text-white text-sm rounded px-2 py-1"
                                                >
                                                    <option value={10}>10</option>
                                                    <option value={20}>20</option>
                                                    <option value={50}>50</option>
                                                    <option value={100}>100</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 justify-between">
                                            <div className="flex items-center gap-2">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => handlePageChange(1)}
                                                    disabled={currentPage === 1}
                                                    className="border-gray-600 text-gray-300 hover:bg-gray-700"
                                                >
                                                    First
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => handlePageChange(currentPage - 1)}
                                                    disabled={currentPage === 1}
                                                    className="border-gray-600 text-gray-300 hover:bg-gray-700"
                                                    data-testid="button-prev-page"
                                                >
                                                    <ChevronLeft className="w-4 h-4" />
                                                    Previous
                                                </Button>

                                                <div className="flex items-center gap-1">
                                                    {(() => {
                                                        const maxVisible = 5;
                                                        const total = totalPages;
                                                        let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
                                                        let end = Math.min(total, start + maxVisible - 1);
                                                        if (end - start + 1 < maxVisible) start = Math.max(1, end - maxVisible + 1);
                                                        const buttons: any[] = [];
                                                        if (start > 1) {
                                                            buttons.push(
                                                                <Button key={1} size="sm" variant="outline" onClick={() => handlePageChange(1)} className="border-gray-600 text-gray-300 hover:bg-gray-700">1</Button>
                                                            );
                                                            if (start > 2) buttons.push(<span key="e1" className="text-gray-400 px-2">...</span>);
                                                        }
                                                        for (let i = start; i <= end; i++) {
                                                            buttons.push(
                                                                <Button
                                                                    key={i}
                                                                    size="sm"
                                                                    variant={i === currentPage ? "default" : "outline"}
                                                                    onClick={() => handlePageChange(i)}
                                                                    className={i === currentPage ? "bg-rosae-red hover:bg-rosae-dark-red" : "border-gray-600 text-gray-300 hover:bg-gray-700"}
                                                                >
                                                                    {i}
                                                                </Button>
                                                            );
                                                        }
                                                        if (end < total) {
                                                            if (end < total - 1) buttons.push(<span key="e2" className="text-gray-400 px-2">...</span>);
                                                            buttons.push(
                                                                <Button key={total} size="sm" variant="outline" onClick={() => handlePageChange(total)} className="border-gray-600 text-gray-300 hover:bg-gray-700">{total}</Button>
                                                            );
                                                        }
                                                        return buttons;
                                                    })()}
                                                </div>


                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => handlePageChange(currentPage + 1)}
                                                    disabled={currentPage === totalPages}
                                                    className="border-gray-600 text-gray-300 hover:bg-gray-700"
                                                    data-testid="button-next-page"
                                                >
                                                    Next
                                                    <ChevronRight className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => handlePageChange(totalPages)}
                                                    disabled={currentPage === totalPages}
                                                    className="border-gray-600 text-gray-300 hover:bg-gray-700"
                                                >
                                                    Last
                                                </Button>
                                            </div>

                                            {/* Quick jump */}
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm text-gray-400">Go to page:</span>
                                                <input
                                                    type="number"
                                                    min={1}
                                                    max={totalPages}
                                                    value={currentPage}
                                                    onChange={(e) => {
                                                        const v = Math.max(1, Math.min(totalPages, Number(e.target.value) || 1));
                                                        handlePageChange(v);
                                                    }}
                                                    className="bg-gray-800 border border-gray-600 text-white text-sm rounded px-2 py-1 w-16 text-center"
                                                />
                                                <span className="text-sm text-gray-400">of {totalPages}</span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : data && data.bookings && Array.isArray(data.bookings) && data.bookings.length > 0 && currentBookings.length === 0 ? (
                            <div className="text-center py-16">
                                <Search className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                                <h3 className="text-xl font-semibold text-white mb-2">No Matching Bookings</h3>
                                <p className="text-gray-400 mb-6">Try adjusting your filters</p>
                                <Button
                                    onClick={() => {
                                        setDateFilter("");
                                        setPhoneFilter("");
                                        setBookingDateFilter("");
                                    }}
                                    variant="outline"
                                    className="border-gray-600 text-gray-300 hover:bg-gray-700"
                                    data-testid="button-clear-filters"
                                >
                                    Clear All Filters
                                </Button>
                            </div>
                        ) : (
                            <div className="text-center py-16">
                                <Calendar className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                                <h3 className="text-xl font-semibold text-white mb-2">No Bookings Found</h3>
                                <p className="text-gray-400 mb-6">Start by creating your first theatre booking</p>
                                <Button
                                    onClick={() => setIsBookingModalOpen(true)}
                                    className="bg-rosae-red hover:bg-rosae-dark-red"
                                    data-testid="button-create-first-booking"
                                >
                                    <Plus className="mr-2 w-4 h-4" />
                                    Create First Booking
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <BookingModal
                    isOpen={isBookingModalOpen}
                    onClose={() => setIsBookingModalOpen(false)}
                    onSuccess={() => {
                        refetch();
                        setIsBookingModalOpen(false);
                    }}
                />

                {/* Review Modal */}
                {
                    reviewBooking && (
                        <ReviewModal
                            open={isReviewModalOpen}
                            onOpenChange={(v) => setIsReviewModalOpen(v)}
                            booking={reviewBooking}
                            onConfirmed={() => {
                                setIsReviewModalOpen(false);
                                setReviewBooking(null);
                                queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
                                refetch();
                            }}
                        />
                    )
                }

                {/* Edit Booking Modal */}
                <Dialog open={isEditModalOpen} onOpenChange={(open) => {
                    setIsEditModalOpen(open);
                    if (!open) {
                        setEditingBooking(null);
                    }
                }}>
                    <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white max-w-md max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>Edit Booking</DialogTitle>
                            <DialogDescription className="text-gray-400">
                                Update booking details{editingBooking?.theatreName ? ` for ${editingBooking.theatreName}` : ''}
                            </DialogDescription>
                        </DialogHeader>

                        {editingBooking ? (
                            <div className="space-y-4">
                                <div>
                                    <label className="text-sm font-medium text-gray-300">Customer Name</label>
                                    <Input
                                        type="text"
                                        value={editingBooking.customerName || ''}
                                        onChange={(e) => setEditingBooking({
                                            ...editingBooking,
                                            customerName: e.target.value
                                        })}
                                        className="bg-gray-800 border-gray-600 text-white mt-1"
                                        data-testid="input-edit-customer-name"
                                    />
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-300">Theatre Name</label>
                                    <Input
                                        type="text"
                                        value={editingBooking.theatreName || ''}
                                        onChange={(e) => setEditingBooking({
                                            ...editingBooking,
                                            theatreName: e.target.value
                                        })}
                                        className="bg-gray-800 border-gray-600 text-white mt-1"
                                        data-testid="input-edit-theatre-name"
                                    />
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-300">Time Slot</label>
                                    <Input
                                        type="text"
                                        value={editingBooking.timeSlot || ''}
                                        onChange={(e) => setEditingBooking({
                                            ...editingBooking,
                                            timeSlot: e.target.value
                                        })}
                                        className="bg-gray-800 border-gray-600 text-white mt-1"
                                        data-testid="input-edit-time-slot"
                                    />
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-300">Booking Date</label>
                                    <Input
                                        type="date"
                                        value={editingBooking.bookingDate || ''}
                                        onChange={(e) => setEditingBooking({
                                            ...editingBooking,
                                            bookingDate: e.target.value
                                        })}
                                        className="bg-gray-800 border-gray-600 text-white mt-1"
                                        data-testid="input-edit-booking-date"
                                    />
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-300">Number of Guests</label>
                                    <Input
                                        type="number"
                                        value={editingBooking.guests ?? 1}
                                        onChange={(e) => setEditingBooking({
                                            ...editingBooking,
                                            guests: parseInt(e.target.value) || 1
                                        })}
                                        className="bg-gray-800 border-gray-600 text-white mt-1"
                                        data-testid="input-edit-guests"
                                    />
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-300">Phone Number</label>
                                    <Input
                                        type="tel"
                                        value={editingBooking.phoneNumber || ''}
                                        onChange={(e) => setEditingBooking({
                                            ...editingBooking,
                                            phoneNumber: e.target.value
                                        })}
                                        className="bg-gray-800 border-gray-600 text-white mt-1"
                                        data-testid="input-edit-phone"
                                    />
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-300">Total Amount</label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={editingBooking.totalAmount ?? 0}
                                        onChange={(e) => setEditingBooking({
                                            ...editingBooking,
                                            totalAmount: parseFloat(e.target.value) || 0
                                        })}
                                        className="bg-gray-800 border-gray-600 text-white mt-1"
                                        data-testid="input-edit-total"
                                    />
                                    <p className="text-xs text-gray-400 mt-1">
                                        Expected: ₹{(Number(editingBooking.cashAmount || 0) + Number(editingBooking.upiAmount || 0) + Number(editingBooking.snacksCash || 0) + Number(editingBooking.snacksUpi || 0)).toFixed(2)}
                                    </p>
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-300">Cash Amount</label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={editingBooking.cashAmount ?? 0}
                                        onChange={(e) => setEditingBooking({
                                            ...editingBooking,
                                            cashAmount: parseFloat(e.target.value) || 0
                                        })}
                                        className="bg-gray-800 border-gray-600 text-white mt-1"
                                        data-testid="input-edit-cash"
                                    />
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-300">UPI Amount</label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={editingBooking.upiAmount ?? 0}
                                        onChange={(e) => setEditingBooking({
                                            ...editingBooking,
                                            upiAmount: parseFloat(e.target.value) || 0
                                        })}
                                        className="bg-gray-800 border-gray-600 text-white mt-1"
                                        data-testid="input-edit-upi"
                                    />
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-300">Snacks Total</label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={editingBooking.snacksAmount || 0}
                                        onChange={(e) => setEditingBooking({
                                            ...editingBooking,
                                            snacksAmount: parseFloat(e.target.value) || 0
                                        })}
                                        className="bg-gray-800 border-gray-600 text-white mt-1"
                                        data-testid="input-edit-snacks-total"
                                    />
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-300">Snacks Cash</label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={editingBooking.snacksCash || 0}
                                        onChange={(e) => {
                                            const newSnacksCash = parseFloat(e.target.value) || 0;
                                            setEditingBooking({
                                                ...editingBooking,
                                                snacksCash: newSnacksCash
                                            });
                                        }}
                                        className="bg-gray-800 border-gray-600 text-white mt-1"
                                        data-testid="input-edit-snacks-cash"
                                    />
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-300">Snacks UPI</label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={editingBooking.snacksUpi || 0}
                                        onChange={(e) => {
                                            const newSnacksUpi = parseFloat(e.target.value) || 0;
                                            setEditingBooking({
                                                ...editingBooking,
                                                snacksUpi: newSnacksUpi
                                            });
                                        }}
                                        className="bg-gray-800 border-gray-600 text-white mt-1"
                                        data-testid="input-edit-snacks-upi"
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-4 text-gray-400">
                                No booking data available
                            </div>
                        )}

                        <DialogFooter>
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setIsEditModalOpen(false);
                                    setEditingBooking(null);
                                }}
                                className="border-gray-600 text-gray-300 hover:bg-gray-700"
                                data-testid="button-cancel-edit"
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={() => {
                                    if (editingBooking) {
                                        editBookingMutation.mutate(editingBooking);
                                    }
                                }}
                                disabled={editBookingMutation.isPending || !editingBooking}
                                className="bg-rosae-red hover:bg-rosae-dark-red"
                                data-testid="button-save-edit"
                            >
                                {editBookingMutation.isPending ? 'Saving...' : 'Save Changes'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>


            </div >

            {/* CDL Points Modal */}
            < CDLPointsModal
                isOpen={cdlModalOpen}
                onClose={() => {
                    setCdlModalOpen(false);
                    setSelectedBookingForCDL(null);
                    refetch();
                }
                }
                booking={selectedBookingForCDL}
            />

            {/* CDL Edit Points Modal */}
            < CDLEditPointsModal
                isOpen={cdlEditModalOpen}
                onClose={() => {
                    setCdlEditModalOpen(false);
                    setSelectedBookingForCDLEdit(null);
                    refetch();
                }}
                booking={selectedBookingForCDLEdit}
            />
        </Layout >
    );
}
