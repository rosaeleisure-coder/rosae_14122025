import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import Layout from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Calendar,
  User,
  Phone,
  Filter,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle,
  Clock
} from "lucide-react";

interface Note {
  id: string;
  title: string;
  description?: string;
  reminderDate?: string;
  status: 'pending' | 'complete';
  createdBy: string;
  assignedEmployees?: string;
  bookingId?: string;
  createdAt: string;
  updatedAt: string;
}

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
}

interface Booking {
  id: string;
  customerName: string;
  phoneNumber: string;
  bookingDate: string;
  timeSlot: string;
}

export default function Notes() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [searchPhone, setSearchPhone] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");

  // Form states
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    reminderDate: "",
    status: "pending" as 'pending' | 'complete',
    assignedEmployees: [] as string[],
  });

  // Fetch employees for dropdown
  const { data: employeesData } = useQuery({
    queryKey: ["/api/users/dropdown"],
    queryFn: async () => {
      const response = await fetch('/api/users/dropdown');
      if (!response.ok) throw new Error('Failed to fetch employees');
      return response.json();
    },
  });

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

  // Search bookings by phone
  const searchBookingsQuery = useQuery({
    queryKey: ["/api/bookings/search", searchPhone],
    queryFn: async () => {
      if (!searchPhone.trim()) return [];
      const response = await fetch(`/api/bookings/search?phone=${encodeURIComponent(searchPhone)}`);
      if (!response.ok) throw new Error('Failed to search bookings');
      return response.json();
    },
    enabled: searchPhone.trim().length > 0,
  });

  // Fetch notes
  const { data: notesData, isLoading: isNotesLoading, refetch: refetchNotes } = useQuery({
    queryKey: ["/api/notes", currentPage, pageSize, statusFilter, searchQuery],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        pageSize: pageSize.toString(),
        ...(statusFilter && { status: statusFilter }),
        ...(searchQuery && { search: searchQuery }),
      });
      const response = await fetch(`/api/notes?${params}`);
      if (!response.ok) throw new Error('Failed to fetch notes');
      return response.json();
    },
  });

  // Create note mutation
  const createNoteMutation = useMutation({
    mutationFn: async (noteData: any) => {
      const response = await apiRequest("POST", "/api/notes", noteData);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Note created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      setIsCreateModalOpen(false);
      resetForm();
      refetchNotes();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create note",
        variant: "destructive",
      });
    },
  });

  // Update note mutation
  const updateNoteMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiRequest("PATCH", `/api/notes/${id}`, data);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Note updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      setIsEditModalOpen(false);
      setEditingNote(null);
      refetchNotes();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update note",
        variant: "destructive",
      });
    },
  });

  // Delete note mutation
  const deleteNoteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/notes/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Note deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      refetchNotes();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete note",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      reminderDate: "",
      status: "pending",
      assignedEmployees: [],
    });
    setSelectedBooking(null);
    setSearchPhone("");
  };

  const handleCreateNote = () => {
    if (!formData.title.trim()) {
      toast({
        title: "Error",
        description: "Title is required",
        variant: "destructive",
      });
      return;
    }

    const noteData = {
      ...formData,
      bookingId: selectedBooking?.id || null,
      assignedEmployees: JSON.stringify(formData.assignedEmployees),
    };

    createNoteMutation.mutate(noteData);
  };

  const handleEditNote = (note: Note) => {
    setEditingNote(note);
    setFormData({
      title: note.title,
      description: note.description || "",
      reminderDate: note.reminderDate || "",
      status: note.status,
      assignedEmployees: note.assignedEmployees ? JSON.parse(note.assignedEmployees) : [],
    });
    setIsEditModalOpen(true);
  };

  const handleUpdateNote = () => {
    if (!editingNote || !formData.title.trim()) {
      toast({
        title: "Error",
        description: "Title is required",
        variant: "destructive",
      });
      return;
    }

    const noteData = {
      ...formData,
      assignedEmployees: JSON.stringify(formData.assignedEmployees),
    };

    updateNoteMutation.mutate({ id: editingNote.id, data: noteData });
  };

  const handleDeleteNote = (id: string) => {
    if (confirm("Are you sure you want to delete this note?")) {
      deleteNoteMutation.mutate(id);
    }
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN');
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'complete':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      default:
        return <AlertCircle className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'complete':
        return 'bg-green-600/20 text-green-400 border-green-600/30';
      case 'pending':
        return 'bg-yellow-600/20 text-yellow-400 border-yellow-600/30';
      default:
        return 'bg-gray-600/20 text-gray-300 border-gray-600/30';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-rosae-black flex items-center justify-center">
        <div className="text-white text-lg">Loading...</div>
      </div>
    );
  }

  const notes = notesData?.notes || [];
  const pagination = notesData?.pagination || {};
  const totalPages = pagination.totalPages || 0;

  return (
    <Layout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Notes</h2>
            <p className="text-gray-400">Manage notes related to bookings</p>
          </div>
          <Button
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-rosae-red hover:bg-rosae-dark-red px-6 py-2"
          >
            <Plus className="mr-2 w-4 h-4" />
            Create Note
          </Button>
        </div>

        {/* Filters */}
        <Card className="bg-rosae-dark-gray border-gray-600 mb-6">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="search" className="text-gray-300">Search Notes</Label>
                <Input
                  id="search"
                  type="text"
                  placeholder="Search by title or description..."
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="status" className="text-gray-300">Status</Label>
                <Select value={statusFilter || "all"} onValueChange={(value) => setStatusFilter(value === "all" ? "" : value)}>
                  <SelectTrigger className="bg-gray-800 border-gray-600 text-white mt-1">
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="complete">Complete</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("");
                    setCurrentPage(1);
                  }}
                  className="border-gray-600 text-gray-300 hover:bg-gray-700"
                >
                  Clear Filters
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notes List */}
        <Card className="bg-rosae-dark-gray border-gray-600">
          <CardContent className="p-6">
            {isNotesLoading ? (
              <div className="flex items-center justify-center h-64 text-gray-400">
                Loading notes...
              </div>
            ) : notes.length > 0 ? (
              <div className="space-y-4">
                {notes.map((note: Note) => (
                  <div key={note.id} className="border border-gray-700 rounded-lg p-4 hover:bg-gray-800/30 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-lg font-semibold text-white">{note.title}</h3>
                          <Badge className={getStatusColor(note.status)}>
                            {getStatusIcon(note.status)}
                            <span className="ml-1 capitalize">{note.status}</span>
                          </Badge>
                        </div>
                        {note.description && (
                          <p className="text-gray-300 mb-2">{note.description}</p>
                        )}
                        <div className="flex items-center gap-4 text-sm text-gray-400">
                          {note.reminderDate && (
                            <div className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              <span>Reminder: {formatDate(note.reminderDate)}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-1">
                            <User className="w-4 h-4" />
                            <span>Created: {formatDate(note.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEditNote(note)}
                          className="border-blue-600/50 text-blue-400 hover:bg-blue-600/20"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteNote(note.id)}
                          className="border-red-600/50 text-red-400 hover:bg-red-600/20"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-4">
                    <div className="text-sm text-gray-400">
                      Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, pagination.total || 0)} of {pagination.total || 0} notes
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="border-gray-600 text-gray-300 hover:bg-gray-700"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        Previous
                      </Button>
                      <span className="text-sm text-gray-400">
                        Page {currentPage} of {totalPages}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="border-gray-600 text-gray-300 hover:bg-gray-700"
                      >
                        Next
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-16">
                <Calendar className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Notes Found</h3>
                <p className="text-gray-400 mb-6">Create your first note to get started</p>
                <Button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="bg-rosae-red hover:bg-rosae-dark-red"
                >
                  <Plus className="mr-2 w-4 h-4" />
                  Create First Note
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Create Note Modal */}
        <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
          <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Note</DialogTitle>
              <DialogDescription className="text-gray-400">
                Create a note related to a booking
              </DialogDescription>
            </DialogHeader>

            <Tabs defaultValue="search" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="search">Search Booking</TabsTrigger>
                <TabsTrigger value="form">Note Details</TabsTrigger>
              </TabsList>

              <TabsContent value="search" className="space-y-4">
                <div>
                  <Label htmlFor="phone-search" className="text-gray-300">Customer Phone Number</Label>
                  <Input
                    id="phone-search"
                    type="tel"
                    placeholder="Enter phone number to search bookings..."
                    className="bg-gray-800 border-gray-600 text-white mt-1"
                    value={searchPhone}
                    onChange={(e) => setSearchPhone(e.target.value)}
                  />
                </div>

                {searchBookingsQuery.isLoading && (
                  <div className="text-center py-4 text-gray-400">Searching...</div>
                )}

                {searchBookingsQuery.data && searchBookingsQuery.data.length > 0 && (
                  <div className="space-y-2">
                    <Label className="text-gray-300">Select Booking</Label>
                    {searchBookingsQuery.data.map((booking: Booking) => (
                      <div
                        key={booking.id}
                        className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                          selectedBooking?.id === booking.id
                            ? 'border-rosae-red bg-rosae-red/10'
                            : 'border-gray-600 hover:border-gray-500'
                        }`}
                        onClick={() => setSelectedBooking(booking)}
                      >
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-gray-400" />
                          <span className="font-medium">{booking.customerName}</span>
                          <Phone className="w-4 h-4 text-gray-400" />
                          <span>{booking.phoneNumber}</span>
                        </div>
                        <div className="text-sm text-gray-400 mt-1">
                          {formatDate(booking.bookingDate)} • {booking.timeSlot}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {searchBookingsQuery.data && searchBookingsQuery.data.length === 0 && searchPhone && (
                  <div className="text-center py-4 text-gray-400">
                    No bookings found for this phone number
                  </div>
                )}
              </TabsContent>

              <TabsContent value="form" className="space-y-4">
                {selectedBooking && (
                  <div className="p-3 bg-gray-800 rounded-lg">
                    <div className="text-sm text-gray-400 mb-1">Selected Booking</div>
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4" />
                      <span>{selectedBooking.customerName}</span>
                      <Phone className="w-4 h-4" />
                      <span>{selectedBooking.phoneNumber}</span>
                    </div>
                  </div>
                )}

                <div>
                  <Label htmlFor="title" className="text-gray-300">Title *</Label>
                  <Input
                    id="title"
                    type="text"
                    placeholder="Note title..."
                    className="bg-gray-800 border-gray-600 text-white mt-1"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="description" className="text-gray-300">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Note description..."
                    className="bg-gray-800 border-gray-600 text-white mt-1"
                    rows={3}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="reminder-date" className="text-gray-300">Reminder Date</Label>
                    <Input
                      id="reminder-date"
                      type="date"
                      className="bg-gray-800 border-gray-600 text-white mt-1"
                      value={formData.reminderDate}
                      onChange={(e) => setFormData({ ...formData, reminderDate: e.target.value })}
                    />
                  </div>

                  <div>
                    <Label htmlFor="status" className="text-gray-300">Status</Label>
                    <Select
                      value={formData.status}
                      onValueChange={(value: 'pending' | 'complete') => setFormData({ ...formData, status: value })}
                    >
                      <SelectTrigger className="bg-gray-800 border-gray-600 text-white mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="complete">Complete</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="assigned" className="text-gray-300">Assign to Employee</Label>
                  <Select
                    value={formData.assignedEmployees.length > 0 ? formData.assignedEmployees[0] : "none"}
                    onValueChange={(value) => setFormData({ ...formData, assignedEmployees: value && value !== "none" ? [value] : [] })}
                  >
                    <SelectTrigger className="bg-gray-800 border-gray-600 text-white mt-1">
                      <SelectValue placeholder="Select an employee..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {employeesData?.users?.map((employee: Employee) => (
                        <SelectItem key={employee.id} value={employee.id}>
                          {employee.first_name} {employee.last_name} ({employee.role})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </TabsContent>
            </Tabs>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsCreateModalOpen(false);
                  resetForm();
                }}
                className="border-gray-600 text-gray-300 hover:bg-gray-700"
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateNote}
                disabled={createNoteMutation.isPending}
                className="bg-rosae-red hover:bg-rosae-dark-red"
              >
                {createNoteMutation.isPending ? 'Creating...' : 'Create Note'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Note Modal */}
        <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
          <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Note</DialogTitle>
              <DialogDescription className="text-gray-400">
                Update note details
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-title" className="text-gray-300">Title *</Label>
                <Input
                  id="edit-title"
                  type="text"
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="edit-description" className="text-gray-300">Description</Label>
                <Textarea
                  id="edit-description"
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-reminder-date" className="text-gray-300">Reminder Date</Label>
                  <Input
                    id="edit-reminder-date"
                    type="date"
                    className="bg-gray-800 border-gray-600 text-white mt-1"
                    value={formData.reminderDate}
                    onChange={(e) => setFormData({ ...formData, reminderDate: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="edit-status" className="text-gray-300">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value: 'pending' | 'complete') => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger className="bg-gray-800 border-gray-600 text-white mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="complete">Complete</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="edit-assigned" className="text-gray-300">Assign to Employee</Label>
                <Select
                  value={formData.assignedEmployees.length > 0 ? formData.assignedEmployees[0] : "none"}
                  onValueChange={(value) => setFormData({ ...formData, assignedEmployees: value && value !== "none" ? [value] : [] })}
                >
                  <SelectTrigger className="bg-gray-800 border-gray-600 text-white mt-1">
                    <SelectValue placeholder="Select an employee..." />
                  </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {employeesData?.users?.map((employee: Employee) => (
                        <SelectItem key={employee.id} value={employee.id}>
                          {employee.first_name} {employee.last_name} ({employee.role})
                        </SelectItem>
                      ))}
                    </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsEditModalOpen(false)}
                className="border-gray-600 text-gray-300 hover:bg-gray-700"
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpdateNote}
                disabled={updateNoteMutation.isPending}
                className="bg-rosae-red hover:bg-rosae-dark-red"
              >
                {updateNoteMutation.isPending ? 'Updating...' : 'Update Note'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}