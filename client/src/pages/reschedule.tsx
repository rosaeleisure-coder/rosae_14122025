import React, { useState } from "react";
import Layout from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Input,
} from "@/components/ui/input";
import {
  Button,
} from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

interface Booking {
  id: string;
  customer_name?: string;
  customerName?: string;
  customer_phone?: string;
  phone_number?: string;
  bookingDate?: string;
  booking_date?: string;
  time_slot?: string;
  timeSlot?: string;
}

interface RescheduleRecord {
  id: string;
  booking_id?: string;
  bookingId?: string;
  old_date?: string;
  oldDate?: string;
  old_time_slot?: string;
  oldTimeSlot?: string;
  new_date?: string;
  newDate?: string;
  new_time_slot?: string;
  newTimeSlot?: string;
  reason: string;
  customer_phone?: string;
  customerPhone?: string;
  customer_name?: string;
  customerName?: string;
  created_at?: string;
  createdAt?: string;
}

export default function ReschedulePage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [phoneFilter, setPhoneFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [newDate, setNewDate] = useState("");
  const [newTimeSlot, setNewTimeSlot] = useState("");
  const [reason, setReason] = useState("");
  const [rescheduleFilterStart, setRescheduleFilterStart] = useState("");
  const [rescheduleFilterEnd, setRescheduleFilterEnd] = useState("");
  const [rescheduleFilterPhone, setRescheduleFilterPhone] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);

  // Fetch time slots from config (others page)
  const { data: config } = useQuery({
    queryKey: ["/api/config"],
    staleTime: 5 * 60 * 1000,
  });
  const timeSlots = (config as any)?.timeSlots || [];

  // Search bookings by phone and date
  const { data: bookings = [], refetch: refetchBookings, isFetching: isFetchingBookings } = useQuery({
    queryKey: ["/api/bookings/search", phoneFilter],
    enabled: false,
    queryFn: async () => {
      if (!phoneFilter) return [];
      const res = await apiRequest("GET", `/api/bookings/search?phone=${encodeURIComponent(phoneFilter)}`);
      const json = await res.json();
      return Array.isArray(json) ? json : [];
    },
  });

  // Fetch reschedules with filters and pagination
  const { data: rescheduleData, refetch: refetchReschedules, isFetching: isFetchingReschedules, isError: rescheduleError, error: rescheduleErrorDetails } = useQuery({
    queryKey: ["/api/reschedules", rescheduleFilterStart, rescheduleFilterEnd, rescheduleFilterPhone, currentPage, pageSize],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (rescheduleFilterStart) params.append("startDate", rescheduleFilterStart);
      if (rescheduleFilterEnd) params.append("endDate", rescheduleFilterEnd);
      if (rescheduleFilterPhone) params.append("phone", rescheduleFilterPhone);
      params.append("page", currentPage.toString());
      params.append("pageSize", pageSize.toString());
      try {
        const res = await apiRequest("GET", `/api/reschedules?${params.toString()}`);
        const json = await res.json();
        return json;
      } catch (error) {
        console.error("Error fetching reschedules:", error);
        throw error;
      }
    },
    staleTime: 60 * 1000,
  });

  const reschedules = rescheduleData?.reschedules || [];
  const pagination = rescheduleData?.pagination;

  // Mutation to submit reschedule
  const rescheduleMutation = useMutation({
    mutationFn: async (payload: { bookingId: string; newDate: string; newTimeSlot: string; reason: string }) => {
      const res = await apiRequest("POST", "/api/reschedules", payload);
      return await res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Booking rescheduled successfully" });
      setSelectedBooking(null);
      setNewDate("");
      setNewTimeSlot("");
      setReason("");
      refetchReschedules();
      refetchBookings();
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message || "Failed to reschedule", variant: "destructive" });
    },
  });

  // Handle booking selection
  function handleSelectBooking(booking: Booking) {
    setSelectedBooking(booking);
    setNewDate(booking.bookingDate || booking.booking_date || "");
    setNewTimeSlot(booking.time_slot || booking.timeSlot || "");
    setReason("");
  }

  // Handle submit reschedule
  function handleSubmit() {
    if (!selectedBooking) {
      toast({ title: "Error", description: "No booking selected", variant: "destructive" });
      return;
    }
    if (!newDate) {
      toast({ title: "Error", description: "Please select a new date", variant: "destructive" });
      return;
    }
    if (!newTimeSlot) {
      toast({ title: "Error", description: "Please select a new time slot", variant: "destructive" });
      return;
    }
    if (!reason.trim()) {
      toast({ title: "Error", description: "Please provide a reason for rescheduling", variant: "destructive" });
      return;
    }
    rescheduleMutation.mutate({
      bookingId: selectedBooking.id,
      newDate,
      newTimeSlot,
      reason: reason.trim(),
    });
  }

  // Reset to first page when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [rescheduleFilterStart, rescheduleFilterEnd, rescheduleFilterPhone]);

  return (
    <Layout>
      <div className="p-6 space-y-6">
        <Card className="bg-rosae-dark-gray border-gray-600">
          <CardHeader>
            <CardTitle>Reschedule Booking</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                placeholder="Search by customer phone number"
                value={phoneFilter}
                onChange={(e) => setPhoneFilter(e.target.value)}
                className="bg-gray-800 border-gray-600 text-white"
              />
              <Input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="bg-gray-800 border-gray-600 text-white"
              />
              <Button onClick={() => refetchBookings()} disabled={!phoneFilter || isFetchingBookings}>
                Search Bookings
              </Button>
            </div>

            {bookings.length > 0 && (
              <div className="overflow-auto max-h-64 border border-gray-700 rounded mt-2">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Booking ID</TableHead>
                      <TableHead>Customer Name</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Booking Date</TableHead>
                      <TableHead>Time Slot</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bookings
                      .filter((b) => !dateFilter || b.bookingDate === dateFilter)
                      .map((booking) => (
                        <TableRow key={booking.id}>
                          <TableCell>{booking.id}</TableCell>
                          <TableCell>{booking.customer_name || booking.customerName || "-"}</TableCell>
                          <TableCell>{booking.customer_phone || booking.phone_number || "-"}</TableCell>
                          <TableCell>{booking.bookingDate || booking.booking_date || "-"}</TableCell>
                          <TableCell>{booking.time_slot || booking.timeSlot || "-"}</TableCell>
                          <TableCell>
                            <Button size="sm" onClick={() => handleSelectBooking(booking)}>
                              Select
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {selectedBooking && (
              <div className="mt-4 space-y-4">
                <h3 className="text-lg font-semibold text-white">Reschedule Booking ID: {selectedBooking.id}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">New Date</label>
                    <Input
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="bg-gray-800 border-gray-600 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">New Time Slot</label>
                    <Select value={newTimeSlot} onValueChange={setNewTimeSlot}>
                      <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                        <SelectValue placeholder="Select new time slot" />
                      </SelectTrigger>
                      <SelectContent>
                        {timeSlots.map((slot: string) => (
                          <SelectItem key={slot} value={slot}>
                            {slot}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Input
                  placeholder="Reason for rescheduling"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="bg-gray-800 border-gray-600 text-white"
                />
                <Button
                  onClick={handleSubmit}
                  disabled={rescheduleMutation.isPending}
                  className="bg-rosae-red hover:bg-rosae-dark-red"
                >
                  {rescheduleMutation.isPending ? "Submitting..." : "Submit Reschedule"}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-rosae-dark-gray border-gray-600">
          <CardHeader>
            <CardTitle>Reschedule Records</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                type="date"
                value={rescheduleFilterStart}
                onChange={(e) => setRescheduleFilterStart(e.target.value)}
                className="bg-gray-800 border-gray-600 text-white"
                placeholder="Start Date"
              />
              <Input
                type="date"
                value={rescheduleFilterEnd}
                onChange={(e) => setRescheduleFilterEnd(e.target.value)}
                className="bg-gray-800 border-gray-600 text-white"
                placeholder="End Date"
              />
              <Input
                placeholder="Filter by phone number"
                value={rescheduleFilterPhone}
                onChange={(e) => setRescheduleFilterPhone(e.target.value)}
                className="bg-gray-800 border-gray-600 text-white"
              />
              <Button onClick={() => refetchReschedules()} disabled={isFetchingReschedules}>
                Filter
              </Button>
            </div>

            <div className="overflow-auto max-h-64 border border-gray-700 rounded">
              {rescheduleError ? (
                <div className="p-4 text-center text-red-400">
                  Error loading reschedule records: {rescheduleErrorDetails?.message || "Failed to fetch reschedules"}
                </div>
              ) : isFetchingReschedules ? (
                <div className="p-4 text-center text-gray-400">Loading reschedule records...</div>
              ) : reschedules.length === 0 ? (
                <div className="p-4 text-center text-gray-400">No reschedule records found</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer Name</TableHead>
                      <TableHead>Old Date & Time</TableHead>
                      <TableHead>New Date & Time</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Created At</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                  {reschedules.length > 0 ? (
                    reschedules.map((r: any) => (
                      <TableRow key={r.id}>
                        <TableCell>{r.customer_name || r.customerName || "Unknown"}</TableCell>
                        <TableCell>
                          {r.old_date || r.oldDate} {r.old_time_slot || r.oldTimeSlot}
                        </TableCell>
                        <TableCell>
                          {r.new_date || r.newDate} {r.new_time_slot || r.newTimeSlot}
                        </TableCell>
                        <TableCell>{r.reason}</TableCell>
                        <TableCell>{r.customer_phone || r.customerPhone || "-"}</TableCell>
                        <TableCell>{new Date(r.created_at || r.createdAt).toLocaleString()}</TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-6">
                        <div className="flex flex-col items-center justify-center space-y-2">
                          <p className="text-muted-foreground">No reschedule records found</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
                </Table>
              )}
            </div>



            {/* Pagination Controls */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex justify-center mt-4">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                        className={cn(
                          "cursor-pointer",
                          currentPage === 1 && "pointer-events-none opacity-50"
                        )}
                      />
                    </PaginationItem>

                    {/* Page numbers */}
                    {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                      .filter(page => {
                        // Show first page, last page, current page, and pages around current
                        return (
                          page === 1 ||
                          page === pagination.totalPages ||
                          Math.abs(page - currentPage) <= 1
                        );
                      })
                      .map((page, index, array) => {
                        // Add ellipsis if there's a gap
                        const prevPage = array[index - 1];
                        if (prevPage && page - prevPage > 1) {
                          return (
                            <React.Fragment key={`ellipsis-${page}`}>
                              <PaginationItem>
                                <span className="px-3 py-2">...</span>
                              </PaginationItem>
                              <PaginationItem>
                                <PaginationLink
                                  onClick={() => setCurrentPage(page)}
                                  isActive={page === currentPage}
                                  className="cursor-pointer"
                                >
                                  {page}
                                </PaginationLink>
                              </PaginationItem>
                            </React.Fragment>
                          );
                        }

                        return (
                          <PaginationItem key={page}>
                            <PaginationLink
                              onClick={() => setCurrentPage(page)}
                              isActive={page === currentPage}
                              className="cursor-pointer"
                            >
                              {page}
                            </PaginationLink>
                          </PaginationItem>
                        );
                      })}

                    <PaginationItem>
                      <PaginationNext
                        onClick={() => setCurrentPage(Math.min(pagination.totalPages, currentPage + 1))}
                        className={cn(
                          "cursor-pointer",
                          currentPage === pagination.totalPages && "pointer-events-none opacity-50"
                        )}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            )}

            {/* Results info */}
            {pagination && (
              <div className="text-center text-sm text-gray-400 mt-2">
                Showing {reschedules.length} of {pagination.total} reschedules
                (Page {pagination.page} of {pagination.totalPages})
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
