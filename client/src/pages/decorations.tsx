import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import React, { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Search, Download, Eye, CheckCircle, XCircle, Image as ImageIcon, ShoppingCart, IndianRupee, Sparkles, MessageSquare, CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis,
} from "@/components/ui/pagination";

export default function DecorationsManagement() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("customer-orders");

  // Customer Orders states
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [searchFilter, setSearchFilter] = useState("");
  const [selectedSubmission, setSelectedSubmission] = useState<any>(null);
  const [showSubmissionDetail, setShowSubmissionDetail] = useState(false);
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Themes states
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [editingTheme, setEditingTheme] = useState<any>(null);

  // Cakes states
  const [showCakeModal, setShowCakeModal] = useState(false);
  const [editingCake, setEditingCake] = useState<any>(null);

  // Decorations states
  const [showDecorationModal, setShowDecorationModal] = useState(false);
  const [editingDecoration, setEditingDecoration] = useState<any>(null);
  const [categoryFilter, setCategoryFilter] = useState("all");

  // ==================================
  // TAB 1: CUSTOMER ORDERS
  // ==================================
  const { data: submissions, isLoading: submissionsLoading } = useQuery({
    queryKey: ["/api/cdl/submissions", paymentStatusFilter],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/cdl/submissions`);
      return await response.json();
    },
  });

  const updatePaymentMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const response = await apiRequest("PATCH", `/api/cdl/submissions/${id}/payment`, {
        paymentStatus: status,
        paymentMethod: "cash",
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cdl/submissions"] });
      toast({ title: "Success", description: "Payment status updated" });
    },
  });

  const filteredSubmissions = (submissions || []).filter((sub: any) => {
    if (paymentStatusFilter !== "all" && sub.paymentStatus !== paymentStatusFilter) return false;
    if (searchFilter && !sub.customerName?.toLowerCase().includes(searchFilter.toLowerCase()) &&
      !sub.customerPhone?.includes(searchFilter)) return false;

    // Filter by booking date
    if (startDate) {
      const bookingDate = sub.booking?.bookingDate;
      if (!bookingDate) return false;
      const bookingDateObj = new Date(bookingDate);
      bookingDateObj.setHours(0, 0, 0, 0);
      const startDateObj = new Date(startDate);
      startDateObj.setHours(0, 0, 0, 0);
      if (bookingDateObj < startDateObj) return false;
    }

    if (endDate) {
      const bookingDate = sub.booking?.bookingDate;
      if (!bookingDate) return false;
      const bookingDateObj = new Date(bookingDate);
      bookingDateObj.setHours(23, 59, 59, 999);
      const endDateTime = new Date(endDate);
      endDateTime.setHours(23, 59, 59, 999);
      if (bookingDateObj > endDateTime) return false;
    }

    return true;
  }).sort((a: any, b: any) =>
    new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );

  // Pagination logic
  const totalPages = Math.ceil(filteredSubmissions.length / itemsPerPage);
  const paginatedSubmissions = filteredSubmissions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Reset to page 1 when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [paymentStatusFilter, searchFilter, startDate, endDate]);

  // ==================================
  // TAB 2: THEMES
  // ==================================
  const { data: themes, isLoading: themesLoading } = useQuery({
    queryKey: ["/api/cdl/themes"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/cdl/themes");
      const data = await response.json();
      // Normalize isActive to boolean for all themes
      return data.map((theme: any) => ({
        ...theme,
        isActive: Boolean(theme.isActive),
      }));
    },
    staleTime: 0, // Always refetch when invalidated
    refetchOnMount: true,
  });

  const createThemeMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/cdl/themes", data);
      return await response.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/themes"] });
      await queryClient.refetchQueries({ queryKey: ["/api/cdl/themes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/v1/config/options"] });
      setShowThemeModal(false);
      setEditingTheme(null);
      toast({ title: "Success", description: "Theme created successfully" });
    },
  });

  const updateThemeMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiRequest("PATCH", `/api/cdl/themes/${id}`, data);
      return await response.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/themes"] });
      await queryClient.refetchQueries({ queryKey: ["/api/cdl/themes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/v1/config/options"] });
      setShowThemeModal(false);
      setEditingTheme(null);
      toast({ title: "Success", description: "Theme updated successfully" });
    },
  });

  const deleteThemeMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/cdl/themes/${id}`);
      return await response.json();
    },
    onMutate: async (id: string) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["/api/cdl/themes"] });

      // Snapshot the previous value
      const previousThemes = queryClient.getQueryData(["/api/cdl/themes"]);

      // Optimistically update to remove the theme
      queryClient.setQueryData(["/api/cdl/themes"], (old: any) => {
        if (!old) return old;
        return old.map((theme: any) =>
          theme.id === id ? { ...theme, isActive: false } : theme
        );
      });

      return { previousThemes };
    },
    onError: (err, id, context) => {
      // Rollback on error
      if (context?.previousThemes) {
        queryClient.setQueryData(["/api/cdl/themes"], context.previousThemes);
      }
      toast({
        title: "Error",
        description: "Failed to delete theme",
        variant: "destructive"
      });
    },
    onSuccess: async () => {
      // Invalidate all theme-related queries
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/themes"] });
      // Force immediate refetch
      await queryClient.refetchQueries({ queryKey: ["/api/cdl/themes"], type: "active" });
      // Also invalidate public CDL queries that might cache themes
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/public"] });
      queryClient.invalidateQueries({ queryKey: ["/api/v1/config/options"] });
      toast({ title: "Success", description: "Theme deactivated" });
    },
  });

  // ==================================
  // TAB 3: CAKES
  // ==================================
  const { data: cakes, isLoading: cakesLoading } = useQuery({
    queryKey: ["/api/cdl/cakes"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/cdl/cakes");
      const data = await response.json();
      // Normalize isActive to boolean and ensure ID is string
      return data.map((cake: any) => ({
        ...cake,
        id: String(cake.id),
        isActive: Boolean(cake.isActive),
      }));
    },
    staleTime: 0, // Always refetch when invalidated
    refetchOnMount: true,
  });

  const createCakeMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/cdl/cakes", data);
      return await response.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/cakes"] });
      await queryClient.refetchQueries({ queryKey: ["/api/cdl/cakes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/v1/config/options"] });
      setShowCakeModal(false);
      setEditingCake(null);
      toast({ title: "Success", description: "Cake created successfully" });
    },
  });

  const updateCakeMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiRequest("PATCH", `/api/cdl/cakes/${id}`, data);
      return await response.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/cakes"] });
      await queryClient.refetchQueries({ queryKey: ["/api/cdl/cakes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/v1/config/options"] });
      setShowCakeModal(false);
      setEditingCake(null);
      toast({ title: "Success", description: "Cake updated successfully" });
    },
  });

  const deleteCakeMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/cdl/cakes/${id}`);
      return await response.json();
    },
    onSuccess: async () => {
      // Invalidate all cake-related queries
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/cakes"] });
      // Force immediate refetch
      await queryClient.refetchQueries({ queryKey: ["/api/cdl/cakes"], type: "active" });
      // Also invalidate public CDL queries that might cache cakes
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/public"] });
      queryClient.invalidateQueries({ queryKey: ["/api/v1/config/options"] });
      toast({ title: "Success", description: "Cake deactivated" });
    },
  });

  // ==================================
  // TAB 4: DECORATIONS
  // ==================================
  const { data: decorations, isLoading: decorationsLoading } = useQuery({
    queryKey: ["/api/cdl/decorations"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/cdl/decorations");
      const data = await response.json();
      // Normalize isActive to boolean for all decorations
      return data.map((decoration: any) => ({
        ...decoration,
        isActive: Boolean(decoration.isActive),
      }));
    },
    staleTime: 0, // Always refetch when invalidated
    refetchOnMount: true,
  });

  const createDecorationMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/cdl/decorations", data);
      return await response.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/decorations"] });
      await queryClient.refetchQueries({ queryKey: ["/api/cdl/decorations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/v1/config/options"] });
      setShowDecorationModal(false);
      setEditingDecoration(null);
      toast({ title: "Success", description: "Decoration created successfully" });
    },
  });

  const updateDecorationMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiRequest("PATCH", `/api/cdl/decorations/${id}`, data);
      return await response.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/decorations"] });
      await queryClient.refetchQueries({ queryKey: ["/api/cdl/decorations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/v1/config/options"] });
      setShowDecorationModal(false);
      setEditingDecoration(null);
      toast({ title: "Success", description: "Decoration updated successfully" });
    },
  });

  const deleteDecorationMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/cdl/decorations/${id}`);
      return await response.json();
    },
    onSuccess: async () => {
      // Invalidate all decoration-related queries
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/decorations"] });
      // Force immediate refetch
      await queryClient.refetchQueries({ queryKey: ["/api/cdl/decorations"], type: "active" });
      // Also invalidate public CDL queries that might cache decorations
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/public"] });
      queryClient.invalidateQueries({ queryKey: ["/api/v1/config/options"] });
      toast({ title: "Success", description: "Decoration deactivated" });
    },
  });

  const filteredDecorations = (decorations || []).filter((deco: any) => {
    if (categoryFilter !== "all" && deco.category !== categoryFilter) return false;
    return true;
  });

  // CWM Message Handler
  const handleCopyCWMMessage = (submission: any) => {
    try {
      const cakes = submission.selectedCakes
        ? JSON.parse(submission.selectedCakes)
        : [];
      const decorations = submission.selectedDecorations
        ? JSON.parse(submission.selectedDecorations)
        : [];

      // Use customer name as special person name
      const specialPersonName = submission.customerName || "the special person";

      // Get theme name
      const themeName =
        submission.selectedTheme?.name || "Theme selected by the customer";

      // Format cakes
      const cakeDetails = cakes
        .map((cake: any) => {
          const name = cake.name || cake.cdl_cake_id || "Cake";
          const quantity = cake.quantity || cake.qty || 1;
          return `${name} × ${quantity}`;
        })
        .join(", ");

      // Get booking date
      const bookingDate = submission.booking?.bookingDate
        ? format(new Date(submission.booking.bookingDate), "MMMM d, yyyy")
        : "the booking date";

      // Create the message template
      const message = `Hello,

Here are the cake order details:

Special Person Name: ${specialPersonName}

Theme: ${themeName}

Cake: ${cakeDetails || "No cake selected"}

Please deliver the cake before ${bookingDate}.

Thank you! 🎂`;

      // Copy to clipboard
      navigator.clipboard.writeText(message).then(() => {
        toast({
          title: "Success",
          description: "Message copied to clipboard!",
        });
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy message",
        variant: "destructive",
      });
    }
  };

  return (
    <Layout>
      <div className="p-6 min-h-screen">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Decorations Management</h1>
          <p className="text-gray-400 text-lg">Manage customer orders, themes, cakes, and decorations</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-rosae-dark-gray border border-gray-600 mb-6 shadow-xl rounded-xl p-1">
            <TabsTrigger
              value="customer-orders"
              className="data-[state=active]:bg-rosae-red data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg px-6 py-3 transition-all duration-200 font-medium text-gray-300"
            >
              Customer Orders
            </TabsTrigger>
            <TabsTrigger
              value="themes"
              className="data-[state=active]:bg-rosae-red data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg px-6 py-3 transition-all duration-200 font-medium text-gray-300"
            >
              Themes
            </TabsTrigger>
            <TabsTrigger
              value="cakes"
              className="data-[state=active]:bg-rosae-red data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg px-6 py-3 transition-all duration-200 font-medium text-gray-300"
            >
              Cakes
            </TabsTrigger>
            <TabsTrigger
              value="decorations"
              className="data-[state=active]:bg-rosae-red data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg px-6 py-3 transition-all duration-200 font-medium text-gray-300"
            >
              Decorations
            </TabsTrigger>
          </TabsList>

          {/* ==================== TAB 1: CUSTOMER ORDERS ==================== */}
          <TabsContent value="customer-orders">
            <Card className="glass-card border-gray-700/50 shadow-2xl rounded-xl overflow-hidden">
              <CardHeader className="border-b border-gray-700/50 bg-gray-900/30 backdrop-blur-sm">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <CardTitle className="text-white text-xl font-bold flex items-center gap-2">
                      <ShoppingCart className="w-5 h-5 text-rosae-red" />
                      Customer Orders
                    </CardTitle>
                    <p className="text-gray-400 mt-1 text-sm">Track and manage CDL submissions</p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                    <Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}>
                      <SelectTrigger className="w-full sm:w-[180px] bg-gray-800/50 border-gray-600/50 text-white rounded-lg hover:bg-gray-800 transition-colors">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-800 border-gray-600">
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="free">Free</SelectItem>
                      </SelectContent>
                    </Select>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full sm:w-[180px] justify-start text-left font-normal bg-gray-800/50 border-gray-600/50 text-white hover:bg-gray-800 transition-colors"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4 text-rosae-red" />
                          {startDate ? format(startDate, "PPP") : "Booking Date From"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0 bg-gray-800 border-gray-600">
                        <Calendar
                          mode="single"
                          selected={startDate}
                          onSelect={setStartDate}
                          initialFocus
                          className="bg-gray-800 text-white"
                        />
                      </PopoverContent>
                    </Popover>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full sm:w-[180px] justify-start text-left font-normal bg-gray-800/50 border-gray-600/50 text-white hover:bg-gray-800 transition-colors"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4 text-rosae-red" />
                          {endDate ? format(endDate, "PPP") : "Booking Date To"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0 bg-gray-800 border-gray-600">
                        <Calendar
                          mode="single"
                          selected={endDate}
                          onSelect={setEndDate}
                          initialFocus
                          className="bg-gray-800 text-white"
                        />
                      </PopoverContent>
                    </Popover>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        placeholder="Search customer..."
                        value={searchFilter}
                        onChange={(e) => setSearchFilter(e.target.value)}
                        className="pl-10 bg-gray-800/50 border-gray-600/50 text-white rounded-lg w-full sm:w-64 focus:ring-rosae-red/50 focus:border-rosae-red/50 transition-all"
                      />
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {submissionsLoading ? (
                  <div className="text-center text-gray-400 py-12">
                    <div className="w-10 h-10 border-4 border-gray-600 border-t-rosae-red rounded-full animate-spin mx-auto mb-4" />
                    <p className="animate-pulse">Loading orders...</p>
                  </div>
                ) : filteredSubmissions.length === 0 ? (
                  <div className="text-center text-gray-400 py-16 flex flex-col items-center justify-center bg-gray-900/20">
                    <div className="w-20 h-20 bg-gray-800/50 rounded-full flex items-center justify-center mb-4">
                      <ShoppingCart className="w-10 h-10 text-gray-500" />
                    </div>
                    <p className="text-xl font-semibold text-white mb-2">No orders found</p>
                    <p className="text-sm max-w-md mx-auto">Orders will appear here once customers submit their CDL selections or try adjusting your filters.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-900/50 border-b border-gray-700/50 text-left text-gray-400 font-semibold text-xs uppercase tracking-wider">
                          <th className="px-6 py-4">Booking ID</th>
                          <th className="px-6 py-4">Customer</th>
                          <th className="px-6 py-4">Dates</th>
                          <th className="px-6 py-4">Theme</th>
                          <th className="px-6 py-4 text-center">Items</th>
                          <th className="px-6 py-4">Financials</th>
                          <th className="px-6 py-4">Status</th>
                          <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-700/30">
                        {paginatedSubmissions.map((sub: any) => {
                          let cakesCount = 0;
                          let decorationsCount = 0;
                          let themeName = '-';

                          try {
                            const cakesDetails = sub.selectedCakes ? JSON.parse(sub.selectedCakes) : [];
                            cakesCount = cakesDetails.length;
                          } catch { cakesCount = 0; }

                          try {
                            const decorationsDetails = sub.selectedDecorations ? JSON.parse(sub.selectedDecorations) : [];
                            decorationsCount = decorationsDetails.length;
                          } catch { decorationsCount = 0; }

                          if (sub.selectedTheme && sub.selectedTheme.name) {
                            themeName = sub.selectedTheme.name;
                          } else if (sub.selectedThemeId) {
                            themeName = 'Theme Selected';
                          }

                          const bookingDate = sub.booking?.bookingDate || '-';

                          return (
                            <tr key={sub.id} className="group hover:bg-gray-800/30 transition-colors duration-200">
                              <td className="px-6 py-4">
                                <span className="font-mono text-xs text-gray-400 bg-gray-800 px-2 py-1 rounded border border-gray-700">
                                  {sub.bookingId?.slice(0, 8)}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <div className="font-medium text-white">{sub.customerName}</div>
                                <div className="text-xs text-gray-500 mt-0.5">{sub.customerPhone}</div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex flex-col gap-1">
                                  <div className="text-xs text-gray-400 flex items-center" title="Submission Date">
                                    <CalendarIcon className="w-3 h-3 mr-1.5 opacity-70" />
                                    Sub: {new Date(sub.submittedAt).toLocaleDateString()}
                                  </div>
                                  <div className="text-xs text-white flex items-center font-medium" title="Booking Date">
                                    <CalendarIcon className="w-3 h-3 mr-1.5 text-rosae-red" />
                                    Bk: {bookingDate !== '-' ? new Date(bookingDate).toLocaleDateString() : '-'}
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-sm font-medium text-white group-hover:text-rosae-red transition-colors">
                                  {themeName}
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex justify-center gap-2">
                                  {cakesCount > 0 && (
                                    <span className="bg-amber-500/10 text-amber-400 px-2.5 py-1 rounded-full text-xs font-medium border border-amber-500/20 flex items-center" title={`${cakesCount} Cakes`}>
                                      🎂 {cakesCount}
                                    </span>
                                  )}
                                  {decorationsCount > 0 && (
                                    <span className="bg-pink-500/10 text-pink-400 px-2.5 py-1 rounded-full text-xs font-medium border border-pink-500/20 flex items-center" title={`${decorationsCount} Decorations`}>
                                      ✨ {decorationsCount}
                                    </span>
                                  )}
                                  {cakesCount === 0 && decorationsCount === 0 && (
                                    <span className="text-gray-600 text-xs">-</span>
                                  )}
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex flex-col items-start gap-1">
                                  <div className="text-sm font-bold text-white">₹{sub.finalAmountToPay || 0}</div>
                                  {sub.totalPointsUsed > 0 && (
                                    <div className="text-xs text-emerald-400 flex items-center">
                                      <Sparkles className="w-3 h-3 mr-1" />
                                      -₹{sub.totalPointsUsed} credits
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <Badge className={`
                                  ${sub.paymentStatus === 'completed' ? 'bg-green-500/10 text-green-400 border-green-500/20 hover:bg-green-500/20' :
                                    sub.paymentStatus === 'free' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20 hover:bg-blue-500/20' :
                                      'bg-yellow-500/10 text-yellow-400 border-yellow-500/20 hover:bg-yellow-500/20'}
                                  transition-colors px-2.5 py-0.5
                                `}>
                                  {sub.paymentStatus}
                                </Badge>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <div className="flex justify-end gap-2 opacity-80 group-hover:opacity-100 transition-opacity">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => {
                                      setSelectedSubmission(sub);
                                      setShowSubmissionDetail(true);
                                    }}
                                    className="h-8 w-8 p-0 hover:bg-gray-700 rounded-full"
                                    title="View Details"
                                  >
                                    <Eye className="w-4 h-4 text-gray-300" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleCopyCWMMessage(sub)}
                                    className="h-8 w-8 p-0 hover:bg-blue-900/30 rounded-full"
                                    title="Copy WhatsApp Message"
                                  >
                                    <MessageSquare className="w-4 h-4 text-blue-400" />
                                  </Button>
                                  {sub.paymentStatus === 'pending' && (
                                    <Button
                                      size="sm"
                                      onClick={() => updatePaymentMutation.mutate({ id: sub.id, status: 'completed' })}
                                      className="h-8 px-3 bg-green-600/80 hover:bg-green-600 text-white text-xs rounded-full shadow-sm"
                                    >
                                      Mark Paid
                                    </Button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex justify-center py-6 border-t border-gray-700/50 bg-gray-900/30">
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious
                            href="#"
                            onClick={(e) => {
                              e.preventDefault();
                              if (currentPage > 1) setCurrentPage(currentPage - 1);
                            }}
                            className={
                              currentPage === 1
                                ? "pointer-events-none opacity-50 text-gray-600"
                                : "cursor-pointer text-gray-300 hover:text-white hover:bg-gray-800"
                            }
                          />
                        </PaginationItem>
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                          (page) => {
                            if (
                              page === 1 ||
                              page === totalPages ||
                              (page >= currentPage - 1 && page <= currentPage + 1)
                            ) {
                              return (
                                <PaginationItem key={page}>
                                  <PaginationLink
                                    href="#"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      setCurrentPage(page);
                                    }}
                                    isActive={currentPage === page}
                                    className={`cursor-pointer ${currentPage === page ? 'bg-rosae-red text-white border-rosae-red' : 'text-gray-300 hover:text-white hover:bg-gray-800 border-transparent'}`}
                                  >
                                    {page}
                                  </PaginationLink>
                                </PaginationItem>
                              );
                            } else if (
                              page === currentPage - 2 ||
                              page === currentPage + 2
                            ) {
                              return (
                                <PaginationItem key={page}>
                                  <PaginationEllipsis className="text-gray-500" />
                                </PaginationItem>
                              );
                            }
                            return null;
                          }
                        )}
                        <PaginationItem>
                          <PaginationNext
                            href="#"
                            onClick={(e) => {
                              e.preventDefault();
                              if (currentPage < totalPages)
                                setCurrentPage(currentPage + 1);
                            }}
                            className={
                              currentPage === totalPages
                                ? "pointer-events-none opacity-50 text-gray-600"
                                : "cursor-pointer text-gray-300 hover:text-white hover:bg-gray-800"
                            }
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                )}

                <div className="text-xs text-gray-500 py-4 text-center border-t border-gray-700/30 bg-gray-900/50 rounded-b-xl">
                  Showing {paginatedSubmissions.length} of {filteredSubmissions.length} orders (Total: {submissions?.length || 0})
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ==================== TAB 2: THEMES ==================== */}
          <TabsContent value="themes">
            <Card className="bg-rosae-dark-gray border-gray-600">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-white">Themes Management</CardTitle>
                  <Button
                    onClick={() => {
                      setEditingTheme(null);
                      setShowThemeModal(true);
                    }}
                    className="bg-rosae-red hover:bg-rosae-dark-red"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Theme
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {themesLoading ? (
                  <div className="text-center text-gray-400 py-8">Loading...</div>
                ) : (themes || []).filter((theme: any) => Boolean(theme.isActive)).length === 0 ? (
                  <div className="text-center text-gray-400 py-8">No active themes found. Click "Add Theme" to create one.</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(themes || []).filter((theme: any) => Boolean(theme.isActive)).map((theme: any) => (
                      <div key={theme.id} className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                        {theme.imageUrl ? (
                          <img
                            src={theme.imageUrl}
                            alt={theme.name}
                            className="w-full h-40 object-cover rounded-lg mb-3"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = 'https://via.placeholder.com/400x250?text=Image+Not+Found';
                            }}
                          />
                        ) : (
                          <div className="w-full h-40 bg-gray-700 rounded-lg mb-3 flex items-center justify-center">
                            <ImageIcon className="w-12 h-12 text-gray-500" />
                          </div>
                        )}
                        <h3 className="text-white font-semibold mb-2">{theme.name}</h3>
                        <p className="text-gray-400 text-sm mb-3 line-clamp-2">{theme.description}</p>
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-rosae-red font-bold">₹{theme.price}</span>
                          <Badge className={theme.isActive ? 'bg-green-600/20 text-green-400' : 'bg-gray-600/20 text-gray-400'}>
                            {theme.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingTheme(theme);
                              setShowThemeModal(true);
                            }}
                            className="flex-1 border-blue-600/40 text-blue-300"
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              // Toggle active status
                              updateThemeMutation.mutate({
                                id: theme.id,
                                data: { isActive: !Boolean(theme.isActive) }
                              });
                            }}
                            className={`flex-1 ${Boolean(theme.isActive)
                              ? 'border-yellow-600/40 text-yellow-300'
                              : 'border-green-600/40 text-green-300'}`}
                          >
                            {Boolean(theme.isActive) ? (
                              <>
                                <XCircle className="w-4 h-4 mr-1" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Activate
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              // Permanently delete theme
                              deleteThemeMutation.mutate(theme.id);
                            }}
                            className="flex-1 border-red-600/40 text-red-300"
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ==================== TAB 3: CAKES ==================== */}
          <TabsContent value="cakes">
            <Card className="bg-rosae-dark-gray border-gray-600">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-white">Cakes Management</CardTitle>
                  <Button
                    onClick={() => {
                      setEditingCake(null);
                      setShowCakeModal(true);
                    }}
                    className="bg-rosae-red hover:bg-rosae-dark-red"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Cake
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {cakesLoading ? (
                  <div className="text-center text-gray-400 py-8">Loading...</div>
                ) : (cakes || []).filter((cake: any) => Boolean(cake.isActive)).length === 0 ? (
                  <div className="text-center text-gray-400 py-8">No active cakes found. Click "Add Cake" to create one.</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(cakes || []).filter((cake: any) => Boolean(cake.isActive)).map((cake: any) => (
                      <div key={cake.id} className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                        {cake.imageUrl ? (
                          <img
                            src={cake.imageUrl}
                            alt={cake.name}
                            className="w-full h-40 object-cover rounded-lg mb-3"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = 'https://via.placeholder.com/400x250?text=Image+Not+Found';
                            }}
                          />
                        ) : (
                          <div className="w-full h-40 bg-gray-700 rounded-lg mb-3 flex items-center justify-center">
                            <ImageIcon className="w-12 h-12 text-gray-500" />
                          </div>
                        )}
                        <h3 className="text-white font-semibold mb-2">{cake.name}</h3>
                        <p className="text-gray-400 text-sm mb-3 line-clamp-2">{cake.description}</p>
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-rosae-red font-bold">
                            {cake.price500gm != null ? `From ₹${cake.price500gm}` : `₹${cake.price}`}
                          </span>
                          <Badge className={cake.isActive ? 'bg-green-600/20 text-green-400' : 'bg-gray-600/20 text-gray-400'}>
                            {cake.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingCake(cake);
                              setShowCakeModal(true);
                            }}
                            className="flex-1 border-blue-600/40 text-blue-300"
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              // Toggle active status
                              updateCakeMutation.mutate({
                                id: cake.id,
                                data: { isActive: !Boolean(cake.isActive) }
                              });
                            }}
                            className={`flex-1 ${Boolean(cake.isActive)
                              ? 'border-yellow-600/40 text-yellow-300'
                              : 'border-green-600/40 text-green-300'}`}
                          >
                            {Boolean(cake.isActive) ? (
                              <>
                                <XCircle className="w-4 h-4 mr-1" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Activate
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              // Permanently delete cake
                              deleteCakeMutation.mutate(cake.id);
                            }}
                            className="flex-1 border-red-600/40 text-red-300"
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ==================== TAB 4: DECORATIONS ==================== */}
          <TabsContent value="decorations">
            <Card className="bg-rosae-dark-gray border-gray-600">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-white">Decorations Management</CardTitle>
                  <div className="flex gap-4">
                    <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                      <SelectTrigger className="w-[180px] bg-gray-800 border-gray-600 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        <SelectItem value="balloons">Balloons</SelectItem>
                        <SelectItem value="lights">Lights</SelectItem>
                        <SelectItem value="flowers">Flowers</SelectItem>
                        <SelectItem value="props">Props</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      onClick={() => {
                        setEditingDecoration(null);
                        setShowDecorationModal(true);
                      }}
                      className="bg-rosae-red hover:bg-rosae-dark-red"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Decoration
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {decorationsLoading ? (
                  <div className="text-center text-gray-400 py-8">Loading...</div>
                ) : filteredDecorations.length === 0 ? (
                  <div className="text-center text-gray-400 py-8">No decorations found.</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredDecorations.map((deco: any) => (
                      <div key={deco.id} className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                        {deco.imageUrl ? (
                          <img
                            src={deco.imageUrl}
                            alt={deco.name}
                            className="w-full h-40 object-cover rounded-lg mb-3"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = 'https://via.placeholder.com/400x250?text=Image+Not+Found';
                            }}
                          />
                        ) : (
                          <div className="w-full h-40 bg-gray-700 rounded-lg mb-3 flex items-center justify-center">
                            <ImageIcon className="w-12 h-12 text-gray-500" />
                          </div>
                        )}
                        <div className="flex justify-between items-center mb-2">
                          <h3 className="text-white font-semibold">{deco.name}</h3>
                          <Badge variant="outline" className="text-xs">{deco.category}</Badge>
                        </div>
                        <p className="text-gray-400 text-sm mb-3 line-clamp-2">{deco.description}</p>
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-rosae-red font-bold">₹{deco.price}</span>
                          <Badge className={Boolean(deco.isActive) ? 'bg-green-600/20 text-green-400' : 'bg-gray-600/20 text-gray-400'}>
                            {Boolean(deco.isActive) ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingDecoration(deco);
                              setShowDecorationModal(true);
                            }}
                            className="flex-1 border-blue-600/40 text-blue-300"
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              // Toggle active status
                              updateDecorationMutation.mutate({
                                id: deco.id,
                                data: { isActive: !Boolean(deco.isActive) }
                              });
                            }}
                            className={`flex-1 ${Boolean(deco.isActive)
                              ? 'border-yellow-600/40 text-yellow-300'
                              : 'border-green-600/40 text-green-300'}`}
                          >
                            {Boolean(deco.isActive) ? (
                              <>
                                <XCircle className="w-4 h-4 mr-1" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Activate
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => deleteDecorationMutation.mutate(deco.id)}
                            className="flex-1 border-red-600/40 text-red-300"
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Theme Modal */}
        <ThemeFormModal
          isOpen={showThemeModal}
          onClose={() => {
            setShowThemeModal(false);
            setEditingTheme(null);
          }}
          theme={editingTheme}
          onSubmit={(data) => {
            if (editingTheme) {
              updateThemeMutation.mutate({ id: editingTheme.id, data });
            } else {
              createThemeMutation.mutate(data);
            }
          }}
        />

        {/* Cake Modal */}
        <CakeFormModal
          isOpen={showCakeModal}
          onClose={() => {
            setShowCakeModal(false);
            setEditingCake(null);
          }}
          cake={editingCake}
          onSubmit={(data: any) => {
            if (editingCake) {
              updateCakeMutation.mutate({ id: editingCake.id, data });
            } else {
              createCakeMutation.mutate(data);
            }
          }}
        />

        {/* Decoration Modal */}
        <DecorationFormModal
          isOpen={showDecorationModal}
          onClose={() => {
            setShowDecorationModal(false);
            setEditingDecoration(null);
          }}
          decoration={editingDecoration}
          onSubmit={(data) => {
            if (editingDecoration) {
              updateDecorationMutation.mutate({ id: editingDecoration.id, data });
            } else {
              createDecorationMutation.mutate(data);
            }
          }}
        />

        {/* Submission Detail Modal */}
        <SubmissionDetailModal
          isOpen={showSubmissionDetail}
          onClose={() => setShowSubmissionDetail(false)}
          submission={selectedSubmission}
        />
      </div>
    </Layout>
  );
}

// Theme Form Modal Component
function ThemeFormModal({ isOpen, onClose, theme, onSubmit }: any) {
  const [name, setName] = useState(theme?.name || "");
  const [description, setDescription] = useState(theme?.description || "");
  const [price, setPrice] = useState(theme?.price || "");
  const [imageUrl, setImageUrl] = useState(theme?.imageUrl || "");
  const [isActive, setIsActive] = useState(theme?.isActive !== undefined ? Boolean(theme.isActive) : true);

  // Update state when theme changes (for editing)
  React.useEffect(() => {
    setName(theme?.name || "");
    setDescription(theme?.description || "");
    setPrice(theme?.price || "");
    setImageUrl(theme?.imageUrl || "");
    setIsActive(theme?.isActive !== undefined ? Boolean(theme.isActive) : true);
  }, [theme]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ name, description, price: 0, imageUrl, isActive: Boolean(isActive) }); // Ensure boolean
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white">
        <DialogHeader>
          <DialogTitle>{theme ? 'Edit Theme' : 'Add New Theme'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="bg-gray-800 border-gray-600" required />
          </div>
          <div>
            <Label>Description</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} className="bg-gray-800 border-gray-600" />
          </div>
          {/* Price removed for themes as they are free */}
          <div className="space-y-2">
            <Label>Image URL</Label>
            <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="bg-gray-800 border-gray-600" />
            {imageUrl && (
              <div className="mt-2">
                <p className="text-sm text-gray-400 mb-1">Image Preview:</p>
                <img
                  src={imageUrl}
                  alt="Preview"
                  className="w-full h-40 object-cover rounded-lg border border-gray-600"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = 'https://via.placeholder.com/400x250?text=Invalid+Image+URL';
                  }}
                />
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <Label>Active</Label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="border-gray-600">Cancel</Button>
            <Button type="submit" className="bg-rosae-red hover:bg-rosae-dark-red">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Cake Form Modal Component
function CakeFormModal({ isOpen, onClose, cake, onSubmit }: any) {
  const [name, setName] = useState(cake?.name || "");
  const [description, setDescription] = useState(cake?.description || "");
  const [price, setPrice] = useState(cake?.price || "");
  const [imageUrl, setImageUrl] = useState(cake?.imageUrl || "");
  const [isActive, setIsActive] = useState(cake?.isActive !== undefined ? Boolean(cake.isActive) : true);
  const [category, setCategory] = useState(cake?.category || "normal");
  const [enableWeightPricing, setEnableWeightPricing] = useState(false);
  const [price500gm, setPrice500gm] = useState("");
  const [price1000gm, setPrice1000gm] = useState("");

  // Update state when cake changes (for editing)
  React.useEffect(() => {
    setName(cake?.name || "");
    setPrice(cake?.price || "");
    setImageUrl(cake?.imageUrl || "");
    setIsActive(cake?.isActive !== undefined ? Boolean(cake.isActive) : true);
    setCategory(cake?.category || "normal");

    // Parse description for weight pricing info
    let parsedDescription = cake?.description || "";
    let weightPricing = false;
    let p500 = "";
    let p1000 = "";

    try {
      const descObj = JSON.parse(cake?.description || "{}");
      if (descObj.enableWeightPricing) {
        weightPricing = true;
        p500 = descObj.price500gm || "";
        p1000 = descObj.price1000gm || "";
        parsedDescription = descObj.originalDescription || "";
      }
    } catch {
      // Not JSON, use as is
    }

    setDescription(parsedDescription);
    setEnableWeightPricing(weightPricing);
    setPrice500gm(p500);
    setPrice1000gm(p1000);
  }, [cake]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data: any = { name, category, description, price: Number(price), imageUrl, isActive: Boolean(isActive) };
    if (enableWeightPricing) {
      data.enableWeightPricing = true;
      data.price500gm = Number(price500gm);
      data.price1000gm = Number(price1000gm);
      // Store weight pricing info in description as JSON
      data.description = JSON.stringify({
        originalDescription: description,
        enableWeightPricing: true,
        price500gm: Number(price500gm),
        price1000gm: Number(price1000gm)
      });
    }
    onSubmit(data);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white">
        <DialogHeader>
          <DialogTitle>{cake ? 'Edit Cake' : 'Add New Cake'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="bg-gray-800 border-gray-600" required />
          </div>
          <div>
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="bg-gray-800 border-gray-600">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-600">
                <SelectItem value="normal">Normal Cake</SelectItem>
                <SelectItem value="premium">Premium Cake</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Description</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} className="bg-gray-800 border-gray-600" />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={enableWeightPricing} onChange={(e) => setEnableWeightPricing(e.target.checked)} />
            <Label>Enable weight-based pricing (500gm/1000gm)</Label>
          </div>
          {enableWeightPricing ? (
            <>
              <div>
                <Label>500gm Price (₹)</Label>
                <Input type="number" value={price500gm} onChange={(e) => setPrice500gm(e.target.value)} className="bg-gray-800 border-gray-600" required />
              </div>
              <div>
                <Label>1000gm Price (₹)</Label>
                <Input type="number" value={price1000gm} onChange={(e) => setPrice1000gm(e.target.value)} className="bg-gray-800 border-gray-600" required />
              </div>
            </>
          ) : (
            <div>
              <Label>Price (₹)</Label>
              <Input type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="bg-gray-800 border-gray-600" required />
            </div>
          )}
          <div className="space-y-2">
            <Label>Image URL</Label>
            <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="bg-gray-800 border-gray-600" />
            {imageUrl && (
              <div className="mt-2">
                <p className="text-sm text-gray-400 mb-1">Image Preview:</p>
                <img
                  src={imageUrl}
                  alt="Preview"
                  className="w-full h-40 object-cover rounded-lg border border-gray-600"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = 'https://via.placeholder.com/400x250?text=Invalid+Image+URL';
                  }}
                />
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <Label>Active</Label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="border-gray-600">Cancel</Button>
            <Button type="submit" className="bg-rosae-red hover:bg-rosae-dark-red">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Decoration Form Modal Component
function DecorationFormModal({ isOpen, onClose, decoration, onSubmit }: any) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("other");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isActive, setIsActive] = useState(true);

  // Reset form when decoration changes
  useEffect(() => {
    if (decoration) {
      setName(decoration.name || "");
      setCategory(decoration.category || "other");
      setDescription(decoration.description || "");
      setPrice(decoration.price?.toString() || "");
      setImageUrl(decoration.imageUrl || "");
      setIsActive(decoration.isActive !== undefined ? Boolean(decoration.isActive) : true);
    } else {
      // Reset to defaults for new decoration
      setName("");
      setCategory("other");
      setDescription("");
      setPrice("");
      setImageUrl("");
      setIsActive(true);
    }
  }, [decoration, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      name,
      category,
      description,
      price: Number(price),
      imageUrl,
      isActive: Boolean(isActive)
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white">
        <DialogHeader>
          <DialogTitle>{decoration ? 'Edit Decoration' : 'Add New Decoration'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="bg-gray-800 border-gray-600" required />
          </div>
          <div>
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="bg-gray-800 border-gray-600">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="balloons">Balloons</SelectItem>
                <SelectItem value="lights">Lights</SelectItem>
                <SelectItem value="flowers">Flowers</SelectItem>
                <SelectItem value="props">Props</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Description</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} className="bg-gray-800 border-gray-600" />
          </div>
          <div>
            <Label>Price (₹)</Label>
            <Input type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="bg-gray-800 border-gray-600" required />
          </div>
          <div className="space-y-2">
            <Label>Image URL</Label>
            <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="bg-gray-800 border-gray-600" />
            {imageUrl && (
              <div className="mt-2">
                <p className="text-sm text-gray-400 mb-1">Image Preview:</p>
                <img
                  src={imageUrl}
                  alt="Preview"
                  className="w-full h-40 object-cover rounded-lg border border-gray-600"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = 'https://via.placeholder.com/400x250?text=Invalid+Image+URL';
                  }}
                />
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <Label>Active</Label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="border-gray-600">Cancel</Button>
            <Button type="submit" className="bg-rosae-red hover:bg-rosae-dark-red">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Submission Detail Modal
function SubmissionDetailModal({ isOpen, onClose, submission }: any) {
  if (!submission || !isOpen) return null;

  // Ensure submission is an object
  if (typeof submission !== 'object' || submission === null) {
    console.error('SubmissionDetailModal: Invalid submission data', submission);
    return null;
  }

  // Safe getter function
  const safeGet = (obj: any, path: string, defaultValue: any = null) => {
    try {
      const keys = path.split('.');
      let result = obj;
      for (const key of keys) {
        if (result == null) return defaultValue;
        result = result[key];
      }
      return result ?? defaultValue;
    } catch {
      return defaultValue;
    }
  };

  // Parse selected items from submission
  let cakesDetails: any[] = [];
  let decorationsDetails: any[] = [];
  let themeName = '-';
  let themePrice = 0;

  try {
    if (submission.selectedCakes) {
      const parsed = typeof submission.selectedCakes === 'string'
        ? JSON.parse(submission.selectedCakes)
        : submission.selectedCakes;
      cakesDetails = Array.isArray(parsed) ? parsed : [];
    } else {
      cakesDetails = [];
    }
  } catch (e) {
    console.error('[OrderDetails] Error parsing cakes:', e, submission.selectedCakes);
    cakesDetails = [];
  }

  try {
    if (submission.selectedDecorations) {
      const parsed = typeof submission.selectedDecorations === 'string'
        ? JSON.parse(submission.selectedDecorations)
        : submission.selectedDecorations;
      decorationsDetails = Array.isArray(parsed) ? parsed : [];
    } else {
      decorationsDetails = [];
    }
  } catch (e) {
    console.error('[OrderDetails] Error parsing decorations:', e, submission.selectedDecorations);
    decorationsDetails = [];
  }

  // Get theme information
  try {
    if (submission.selectedTheme && submission.selectedTheme.name) {
      themeName = submission.selectedTheme.name;
      themePrice = submission.selectedTheme.price || submission.selectedThemePrice || 0;
    } else if (submission.selectedThemeId) {
      themeName = 'Theme Selected';
      themePrice = submission.selectedThemePrice || 0;
    }
  } catch (e) {
    console.error('[OrderDetails] Error getting theme info:', e);
    themeName = '-';
    themePrice = 0;
  }

  // Get booking date
  const bookingDate = safeGet(submission, 'booking.bookingDate', '-');

  // Render order details modal
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-rosae-red">Order Details</DialogTitle>
          <DialogDescription className="text-gray-400">
            Complete breakdown of customer selections
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6">
          {/* Customer Information */}
          <div className="bg-gray-800/50 rounded-lg p-4">
            <h3 className="text-sm text-gray-400 uppercase tracking-wider mb-3">Customer Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500">Name</p>
                <p className="text-white font-medium">{submission.customerName || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Phone</p>
                <p className="text-gray-300">{submission.customerPhone || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Submission Date</p>
                <p className="text-gray-300">
                  {(() => {
                    try {
                      const dateStr = submission.submittedAt || submission.createdAt;
                      if (!dateStr) return 'N/A';
                      const date = new Date(dateStr);
                      if (isNaN(date.getTime())) return 'N/A';
                      return date.toLocaleDateString();
                    } catch {
                      return 'N/A';
                    }
                  })()}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Booking Date</p>
                <p className="text-gray-300">
                  {bookingDate !== '-' && bookingDate
                    ? (() => {
                      try {
                        return new Date(bookingDate).toLocaleDateString();
                      } catch {
                        return bookingDate;
                      }
                    })()
                    : 'N/A'}
                </p>
              </div>
            </div>
          </div>

          {/* Theme Selection */}
          {themeName !== '-' && (
            <div className="bg-gray-800/50 rounded-lg p-4">
              <h3 className="text-sm text-gray-400 uppercase tracking-wider mb-3">Theme</h3>
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-white font-medium">{themeName}</p>
                  {(themePrice || 0) > 0 && <p className="text-xs text-gray-500">Price: ₹{(themePrice || 0).toFixed(2)}</p>}
                </div>
                <div className="text-right">
                  {(submission.themePointsUsed || 0) > 0 && (
                    <p className="text-emerald-400 text-sm">Credits Applied: -₹{(submission.themePointsUsed || 0).toFixed(2)}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Cakes Selection */}
          {Array.isArray(cakesDetails) && cakesDetails.length > 0 && (
            <div className="bg-gray-800/50 rounded-lg p-4">
              <h3 className="text-sm text-gray-400 uppercase tracking-wider mb-3">Cakes</h3>
              <div className="space-y-3">
                {cakesDetails.map((cake: any, idx: number) => (
                  <div key={idx} className="flex justify-between items-start border-b border-gray-700 pb-2 last:border-0">
                    <div className="flex-1">
                      <p className="text-white font-medium">{cake.name || cake.cdl_cake_id || "Unknown"}</p>
                      <p className="text-xs text-gray-500">Quantity: {cake.quantity || cake.qty || 1} × ₹{parseFloat(cake.price || 0).toFixed(2)}</p>
                      {(cake.weight || cake.weightUnit) && (
                        <p className="text-xs text-gray-400">Weight: {cake.weight || ""}{cake.weightUnit || ""}</p>
                      )}
                      {cake.nameOnCake && (
                        <p className="text-xs text-amber-400">Name on Cake: {cake.nameOnCake}</p>
                      )}
                      {cake.category && <p className="text-xs text-amber-400">{cake.category}</p>}
                    </div>
                    <div className="text-right">
                      <p className="text-white font-medium">₹{(parseFloat(cake.price || 0) * (cake.quantity || cake.qty || 1)).toFixed(2)}</p>
                    </div>
                  </div>
                ))}
                <div className="flex justify-between items-center pt-2 border-t border-gray-600 mt-2">
                  <span className="text-gray-400 font-medium">Cakes Subtotal</span>
                  <span className="text-white font-bold">₹{parseFloat(submission.cakesSubtotal || 0).toFixed(2)}</span>
                </div>

              </div>
            </div>
          )}

          {/* Decorations Selection */}
          {Array.isArray(decorationsDetails) && decorationsDetails.length > 0 && (
            <div className="bg-gray-800/50 rounded-lg p-4">
              <h3 className="text-sm text-gray-400 uppercase tracking-wider mb-3">Decorations</h3>
              <div className="space-y-3">
                {decorationsDetails.map((deco: any, idx: number) => (
                  <div key={idx} className="flex justify-between items-start border-b border-gray-700 pb-2 last:border-0">
                    <div className="flex-1">
                      <p className="text-white font-medium">{deco.name || deco.cdl_decoration_id || "Unknown"}</p>
                      <p className="text-xs text-gray-500">Quantity: {deco.quantity || deco.qty || 1} × ₹{parseFloat(deco.price || 0).toFixed(2)}</p>
                      {deco.category && <p className="text-xs text-pink-400">{deco.category}</p>}
                    </div>
                    <div className="text-right">
                      <p className="text-white font-medium">₹{(parseFloat(deco.price || 0) * (deco.quantity || deco.qty || 1)).toFixed(2)}</p>
                    </div>
                  </div>
                ))}
                <div className="flex justify-between items-center pt-2 border-t border-gray-600 mt-2">
                  <span className="text-gray-400 font-medium">Decorations Subtotal</span>
                  <span className="text-white font-bold">₹{parseFloat(submission.decorationsSubtotal || 0).toFixed(2)}</span>
                </div>
                {(submission.decorationPointsUsed || 0) > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-emerald-400 text-sm">Decoration Credits Applied</span>
                    <span className="text-emerald-400 font-bold">-₹{(submission.decorationPointsUsed || 0).toFixed(2)}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Custom Requests */}
          {submission.customRequests && (
            <div className="bg-gray-800/50 rounded-lg p-4">
              <h3 className="text-sm text-gray-400 uppercase tracking-wider mb-3">Custom Requests</h3>
              <p className="text-white whitespace-pre-wrap">{submission.customRequests}</p>
            </div>
          )}

          {/* Financial Summary */}
          <div className="bg-gray-800/50 rounded-lg p-4 border-2 border-rosae-red/30">
            <h3 className="text-sm text-gray-400 uppercase tracking-wider mb-3">Financial Summary</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-300">Subtotal</span>
                <span className="text-white font-medium">₹{(parseFloat(submission.cakesSubtotal || 0) + parseFloat(submission.decorationsSubtotal || 0)).toFixed(2)}</span>
              </div>
              {(submission.totalPointsUsed || 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-emerald-400">Total Credits Applied</span>
                  <span className="text-emerald-400 font-bold">-₹{parseFloat(submission.totalPointsUsed || 0).toFixed(2)}</span>
                </div>
              )}
              <div className="border-t-2 border-gray-600 pt-2 mt-2">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-semibold">Final Amount</span>
                  <span className="text-rosae-red font-bold text-2xl">₹{(parseFloat(submission.cakesSubtotal || 0) + parseFloat(submission.decorationsSubtotal || 0) - parseFloat(submission.totalPointsUsed || 0)).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={onClose} className="bg-gray-700 hover:bg-gray-600">Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
