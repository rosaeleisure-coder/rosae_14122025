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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Search, Edit, Trash2, AlertCircle, CheckCircle, Clock, User, MessageSquare, Send } from "lucide-react";

export default function Infrastructure() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingIssue, setEditingIssue] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);

  // Filters
  const [statusFilter, setStatusFilter] = useState("");
  const [assignedFilter, setAssignedFilter] = useState("");
  const [searchFilter, setSearchFilter] = useState("");

  // Form states
  const [newIssue, setNewIssue] = useState({
    title: "",
    description: "",
    customerDetails: "",
    assignedEmployee: "",
    expectedCompletionDate: "",
    status: "In-progress"
  });

  const [editIssue, setEditIssue] = useState({
    title: "",
    description: "",
    customerDetails: "",
    assignedEmployee: "",
    expectedCompletionDate: "",
    status: "In-progress",
    rootCause: "",
    resolutionSteps: ""
  });

  // Comments state
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [selectedIssueForComments, setSelectedIssueForComments] = useState<any>(null);
  const [showCommentsModal, setShowCommentsModal] = useState(false);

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

  // Fetch issues
  const { data, isLoading: isIssuesLoading, refetch } = useQuery({
    queryKey: ["/api/infrastructure-issues", currentPage, pageSize, statusFilter, assignedFilter, searchFilter],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        pageSize: pageSize.toString(),
        ...(statusFilter && { status: statusFilter }),
        ...(assignedFilter && { assignedEmployee: assignedFilter }),
        ...(searchFilter && { search: searchFilter })
      });
      const response = await fetch(`/api/infrastructure-issues?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch infrastructure issues');
      }
      return response.json();
    },
  });

  // Fetch users for assignment dropdown
  const { data: usersData } = useQuery({
    queryKey: ["/api/users"],
    queryFn: async () => {
      const response = await fetch('/api/users');
      if (!response.ok) {
        throw new Error('Failed to fetch users');
      }
      return response.json();
    },
  });

  // Add issue mutation
  const addIssueMutation = useMutation({
    mutationFn: async (issueData: any) => {
      const response = await apiRequest("POST", "/api/infrastructure-issues", issueData);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Infrastructure issue created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/infrastructure-issues"] });
      setIsAddModalOpen(false);
      resetNewIssueForm();
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create infrastructure issue",
        variant: "destructive",
      });
    },
  });

  // Update issue mutation
  const updateIssueMutation = useMutation({
    mutationFn: async ({ id, issueData }: { id: string; issueData: any }) => {
      const response = await apiRequest("PATCH", `/api/infrastructure-issues/${id}`, issueData);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Infrastructure issue updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/infrastructure-issues"] });
      setIsEditModalOpen(false);
      setEditingIssue(null);
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update infrastructure issue",
        variant: "destructive",
      });
    },
  });

  // Delete issue mutation
  const deleteIssueMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/infrastructure-issues/${id}`);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Infrastructure issue deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/infrastructure-issues"] });
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete infrastructure issue",
        variant: "destructive",
      });
    },
  });

  const resetNewIssueForm = () => {
    setNewIssue({
      title: "",
      description: "",
      customerDetails: "",
      assignedEmployee: "",
      expectedCompletionDate: "",
      status: "In-progress"
    });
  };

  const handleEditIssue = (issue: any) => {
    setEditingIssue(issue);
    setEditIssue({
      title: issue.title || "",
      description: issue.description || "",
      customerDetails: issue.customerDetails || "",
      assignedEmployee: issue.assignedEmployee || "",
      expectedCompletionDate: issue.expectedCompletionDate || "",
      status: issue.status || "In-progress",
      rootCause: issue.rootCause || "",
      resolutionSteps: issue.resolutionSteps || ""
    });
    setIsEditModalOpen(true);
  };

  const handleDeleteIssue = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this infrastructure issue?")) {
      deleteIssueMutation.mutate(id);
    }
  };

  // Comments functions
  const fetchComments = async (issueId: string) => {
    try {
      const response = await fetch(`/api/infrastructure-issues/${issueId}/comments`);
      if (response.ok) {
        const commentsData = await response.json();
        setComments(commentsData);
      }
    } catch (error) {
      console.error("Error fetching comments:", error);
    }
  };

  const handleViewComments = (issue: any) => {
    setSelectedIssueForComments(issue);
    fetchComments(issue.id);
    setShowCommentsModal(true);
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !selectedIssueForComments) return;

    try {
      const response = await apiRequest("POST", `/api/infrastructure-issues/${selectedIssueForComments.id}/comments`, {
        comment: newComment.trim()
      });

      if (response.ok) {
        setNewComment("");
        fetchComments(selectedIssueForComments.id);
        toast({
          title: "Success",
          description: "Comment added successfully",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add comment",
        variant: "destructive",
      });
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!window.confirm("Are you sure you want to delete this comment?")) return;

    try {
      const response = await apiRequest("DELETE", `/api/infrastructure-issues/comments/${commentId}`);

      if (response.ok) {
        fetchComments(selectedIssueForComments.id);
        toast({
          title: "Success",
          description: "Comment deleted successfully",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete comment",
        variant: "destructive",
      });
    }
  };

  const handleStatusChange = (issue: any, newStatus: string) => {
    updateIssueMutation.mutate({
      id: issue.id,
      issueData: { ...issue, status: newStatus }
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Completed':
        return <CheckCircle className="w-4 h-4" />;
      case 'In-progress':
        return <Clock className="w-4 h-4" />;
      case 'Started':
        return <AlertCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Completed':
        return 'bg-green-600/20 text-green-400 border-green-600/30';
      case 'In-progress':
        return 'bg-yellow-600/20 text-yellow-400 border-yellow-600/30';
      case 'Started':
        return 'bg-blue-600/20 text-blue-400 border-blue-600/30';
      default:
        return 'bg-gray-600/20 text-gray-300 border-gray-600/30';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-rosae-black flex items-center justify-center">
        <div className="text-white text-lg">Loading...</div>
      </div>
    );
  }

  const issues = data?.issues || [];
  const totalPages = data?.pagination?.totalPages || 0;

  return (
    <Layout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-white">Infrastructure Issues</h2>
            <p className="text-gray-400">Track and manage customer-reported infrastructure issues</p>
          </div>
          <Button
            onClick={() => setIsAddModalOpen(true)}
            className="bg-rosae-red hover:bg-rosae-dark-red px-6 py-2"
          >
            <Plus className="mr-2 w-4 h-4" />
            Add Issue
          </Button>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="relative">
            <Input
              type="text"
              placeholder="Search issues..."
              className="bg-gray-800 border-gray-600 text-white pr-10"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
            />
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          </div>

          <Select value={statusFilter} onValueChange={(value) => value ? setStatusFilter(value) : setStatusFilter("")}>
            <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="In-progress">In-progress</SelectItem>
              <SelectItem value="Started">Started</SelectItem>
              <SelectItem value="Completed">Completed</SelectItem>
            </SelectContent>
          </Select>

          <Select value={assignedFilter} onValueChange={(value) => value ? setAssignedFilter(value) : setAssignedFilter("")}>
            <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
              <SelectValue placeholder="Filter by assigned" />
            </SelectTrigger>
            <SelectContent>
              {usersData?.users?.map((u: any) => (
                <SelectItem key={u.id} value={u.id}>
                  {u.first_name} {u.last_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {(statusFilter || assignedFilter || searchFilter) && (
            <Button
              variant="outline"
              onClick={() => {
                setStatusFilter("");
                setAssignedFilter("");
                setSearchFilter("");
              }}
              className="border-gray-600 text-gray-300 hover:bg-gray-700"
            >
              Clear Filters
            </Button>
          )}
        </div>

        <Card className="bg-rosae-dark-gray border-gray-600">
          <CardContent className="p-6">
            {isIssuesLoading ? (
              <div className="flex items-center justify-center h-64 text-gray-400">
                Loading infrastructure issues...
              </div>
            ) : issues.length > 0 ? (
              <div className="space-y-4">
                {issues.map((issue: any) => (
                  <Card key={issue.id} className="bg-gray-800 border-gray-700">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold text-white">{issue.title}</h3>
                            <Badge className={getStatusColor(issue.status)}>
                              {getStatusIcon(issue.status)}
                              <span className="ml-1">{issue.status}</span>
                            </Badge>
                          </div>

                          {issue.description && (
                            <p className="text-gray-300 mb-2">{issue.description}</p>
                          )}

                          <div className="flex items-center gap-4 text-sm text-gray-400">
                            {issue.customerDetails && (
                              <div className="flex items-center gap-1">
                                <User className="w-4 h-4" />
                                <span>{issue.customerDetails}</span>
                              </div>
                            )}

                            {issue.expectedCompletionDate && (
                              <div>
                                Expected: {formatDate(issue.expectedCompletionDate)}
                              </div>
                            )}

                            {issue.assignedEmployeeName && (
                              <div>
                                Assigned: {issue.assignedEmployeeName}
                              </div>
                            )}
                          </div>

                          {issue.status === 'Completed' && (issue.rootCause || issue.resolutionSteps) && (
                            <div className="mt-3 p-3 bg-gray-700 rounded">
                              {issue.rootCause && (
                                <p className="text-sm text-gray-300 mb-1">
                                  <strong>Root Cause:</strong> {issue.rootCause}
                                </p>
                              )}
                              {issue.resolutionSteps && (
                                <p className="text-sm text-gray-300">
                                  <strong>Resolution:</strong> {issue.resolutionSteps}
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 ml-4">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleViewComments(issue)}
                            className="border-purple-600/50 text-purple-400 hover:bg-purple-600/20"
                          >
                            <MessageSquare className="w-4 h-4 mr-1" />
                            Comments
                          </Button>

                          {(user?.role === 'admin' || user?.id === issue.createdBy) && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEditIssue(issue)}
                                className="border-blue-600/50 text-blue-400 hover:bg-blue-600/20"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>

                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteIssue(issue.id)}
                                className="border-red-600/50 text-red-400 hover:bg-red-600/20"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </>
                          )}

                          {user?.role === 'admin' && (
                            <Select
                              value={issue.status}
                              onValueChange={(value) => handleStatusChange(issue, value)}
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="In-progress">In-progress</SelectItem>
                                <SelectItem value="Started">Started</SelectItem>
                                <SelectItem value="Completed">Completed</SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex justify-center gap-2 mt-6">
                    <Button
                      variant="outline"
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="border-gray-600 text-gray-300 hover:bg-gray-700"
                    >
                      Previous
                    </Button>

                    <span className="text-gray-400 py-2 px-4">
                      Page {currentPage} of {totalPages}
                    </span>

                    <Button
                      variant="outline"
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      className="border-gray-600 text-gray-300 hover:bg-gray-700"
                    >
                      Next
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-16">
                <AlertCircle className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Infrastructure Issues Found</h3>
                <p className="text-gray-400 mb-6">
                  {searchFilter || statusFilter || assignedFilter
                    ? "Try adjusting your filters"
                    : "Start by creating your first infrastructure issue"}
                </p>
                <Button
                  onClick={() => setIsAddModalOpen(true)}
                  className="bg-rosae-red hover:bg-rosae-dark-red"
                >
                  <Plus className="mr-2 w-4 h-4" />
                  Add First Issue
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Add Issue Modal */}
        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add Infrastructure Issue</DialogTitle>
              <DialogDescription className="text-gray-400">
                Create a new infrastructure issue for tracking
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={newIssue.title}
                  onChange={(e) => setNewIssue({ ...newIssue, title: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  placeholder="Brief title for the issue"
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={newIssue.description}
                  onChange={(e) => setNewIssue({ ...newIssue, description: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  placeholder="Detailed description of the issue"
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="customerDetails">Customer Details</Label>
                <Input
                  id="customerDetails"
                  value={newIssue.customerDetails}
                  onChange={(e) => setNewIssue({ ...newIssue, customerDetails: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  placeholder="Customer name or contact info"
                />
              </div>

              <div>
                <Label htmlFor="assignedEmployee">Assigned Employee</Label>
                <Select
                  value={newIssue.assignedEmployee}
                  onValueChange={(value) => setNewIssue({ ...newIssue, assignedEmployee: value })}
                >
                  <SelectTrigger className="bg-gray-800 border-gray-600 text-white mt-1">
                    <SelectValue placeholder="Select employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {usersData?.users?.map((u: any) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.first_name} {u.last_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="expectedCompletionDate">Expected Completion Date</Label>
                <Input
                  id="expectedCompletionDate"
                  type="date"
                  value={newIssue.expectedCompletionDate}
                  onChange={(e) => setNewIssue({ ...newIssue, expectedCompletionDate: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsAddModalOpen(false);
                  resetNewIssueForm();
                }}
                className="border-gray-600 text-gray-300 hover:bg-gray-700"
              >
                Cancel
              </Button>
              <Button
                onClick={() => addIssueMutation.mutate(newIssue)}
                disabled={addIssueMutation.isPending || !newIssue.title.trim()}
                className="bg-rosae-red hover:bg-rosae-dark-red"
              >
                {addIssueMutation.isPending ? 'Creating...' : 'Create Issue'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Issue Modal */}
        <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
          <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Infrastructure Issue</DialogTitle>
              <DialogDescription className="text-gray-400">
                Update issue details and status
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-title">Title *</Label>
                <Input
                  id="edit-title"
                  value={editIssue.title}
                  onChange={(e) => setEditIssue({ ...editIssue, title: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                />
              </div>

              <div>
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={editIssue.description}
                  onChange={(e) => setEditIssue({ ...editIssue, description: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="edit-customerDetails">Customer Details</Label>
                <Input
                  id="edit-customerDetails"
                  value={editIssue.customerDetails}
                  onChange={(e) => setEditIssue({ ...editIssue, customerDetails: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                />
              </div>

              <div>
                <Label htmlFor="edit-assignedEmployee">Assigned Employee</Label>
                <Select
                  value={editIssue.assignedEmployee}
                  onValueChange={(value) => setEditIssue({ ...editIssue, assignedEmployee: value })}
                >
                  <SelectTrigger className="bg-gray-800 border-gray-600 text-white mt-1">
                    <SelectValue placeholder="Select employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {usersData?.users?.map((u: any) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.first_name} {u.last_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="edit-expectedCompletionDate">Expected Completion Date</Label>
                <Input
                  id="edit-expectedCompletionDate"
                  type="date"
                  value={editIssue.expectedCompletionDate}
                  onChange={(e) => setEditIssue({ ...editIssue, expectedCompletionDate: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                />
              </div>

              <div>
                <Label htmlFor="edit-status">Status</Label>
                <Select
                  value={editIssue.status}
                  onValueChange={(value) => setEditIssue({ ...editIssue, status: value })}
                >
                  <SelectTrigger className="bg-gray-800 border-gray-600 text-white mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="In-progress">In-progress</SelectItem>
                    <SelectItem value="Started">Started</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="edit-rootCause">Root Cause</Label>
                <Textarea
                  id="edit-rootCause"
                  value={editIssue.rootCause}
                  onChange={(e) => setEditIssue({ ...editIssue, rootCause: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  placeholder="What was the root cause of the issue?"
                  rows={2}
                />
              </div>

              <div>
                <Label htmlFor="edit-resolutionSteps">Resolution Steps</Label>
                <Textarea
                  id="edit-resolutionSteps"
                  value={editIssue.resolutionSteps}
                  onChange={(e) => setEditIssue({ ...editIssue, resolutionSteps: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  placeholder="Steps taken to resolve the issue"
                  rows={2}
                />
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
                onClick={() => updateIssueMutation.mutate({
                  id: editingIssue.id,
                  issueData: editIssue
                })}
                disabled={updateIssueMutation.isPending || !editIssue.title.trim()}
                className="bg-rosae-red hover:bg-rosae-dark-red"
              >
                {updateIssueMutation.isPending ? 'Updating...' : 'Update Issue'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Comments Modal */}
        <Dialog open={showCommentsModal} onOpenChange={setShowCommentsModal}>
          <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white max-w-2xl max-h-[80vh] overflow-hidden">
            <DialogHeader>
              <DialogTitle>Comments - {selectedIssueForComments?.title}</DialogTitle>
              <DialogDescription className="text-gray-400">
                Collaborate on resolving this infrastructure issue
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col h-96">
              {/* Comments List */}
              <div className="flex-1 overflow-y-auto space-y-3 mb-4">
                {comments.length === 0 ? (
                  <div className="text-center text-gray-400 py-8">
                    <MessageSquare className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No comments yet. Be the first to add one!</p>
                  </div>
                ) : (
                  comments.map((comment: any) => (
                    <div key={comment.id} className="bg-gray-800 rounded-lg p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-white">{comment.createdByName}</span>
                            <span className="text-xs text-gray-400">
                              {new Date(comment.createdAt).toLocaleString('en-IN')}
                            </span>
                          </div>
                          <p className="text-gray-300 text-sm">{comment.comment}</p>
                        </div>
                        {(user?.role === 'admin' || user?.id === comment.createdBy) && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteComment(comment.id)}
                            className="text-red-400 hover:text-red-300 hover:bg-red-600/20 ml-2"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Add Comment */}
              <div className="border-t border-gray-600 pt-4">
                <div className="flex gap-2">
                  <Input
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Add a comment..."
                    className="bg-gray-800 border-gray-600 text-white flex-1"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleAddComment();
                      }
                    }}
                  />
                  <Button
                    onClick={handleAddComment}
                    disabled={!newComment.trim()}
                    className="bg-rosae-red hover:bg-rosae-dark-red px-4"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}