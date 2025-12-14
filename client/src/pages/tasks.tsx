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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Plus, Search, Edit, Trash2, Calendar as CalendarIcon, CheckCircle, Clock, AlertCircle, Users, Filter } from "lucide-react";
import { format, isSameDay, startOfMonth, endOfMonth, eachDayOfInterval } from "date-fns";

export default function Tasks() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());

  // Filters
  const [statusFilter, setStatusFilter] = useState("");
  const [assignedFilter, setAssignedFilter] = useState("");
  const [searchFilter, setSearchFilter] = useState("");

  // Form states
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    assignedUsers: "",
    status: "pending",
    notes: "",
    date: format(new Date(), "yyyy-MM-dd")
  });

  const [editTask, setEditTask] = useState({
    title: "",
    description: "",
    assignedUsers: "",
    status: "pending",
    notes: "",
    date: format(new Date(), "yyyy-MM-dd")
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

  // Fetch tasks
  const { data, isLoading: isTasksLoading, refetch } = useQuery({
    queryKey: ["/api/tasks", statusFilter, assignedFilter, searchFilter],
    queryFn: async () => {
      const params = new URLSearchParams({
        ...(statusFilter && { status: statusFilter }),
        ...(assignedFilter && { assignedUsers: assignedFilter }),
        ...(searchFilter && { search: searchFilter })
      });
      const response = await fetch(`/api/tasks?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch tasks');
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

  // Add task mutation
  const addTaskMutation = useMutation({
    mutationFn: async (taskData: any) => {
      const response = await apiRequest("POST", "/api/tasks", taskData);
      return await response.json();
    },
    onSuccess: (newTask) => {
      toast({
        title: "Success",
        description: "Task created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      setIsAddModalOpen(false);
      resetNewTaskForm();

      // Send notifications to assigned users
      if (newTask.assignedUsers && Array.isArray(newTask.assignedUsers)) {
        newTask.assignedUsers.forEach((userId: string) => {
          if (userId !== user?.id) {
            // Create notification for each assigned user
            apiRequest("POST", "/api/notifications", {
              userId,
              title: "New Task Assigned",
              body: `Task: ${newTask.title}`,
              type: "task",
              relatedType: "task",
              relatedId: newTask.id,
            }).catch(console.error);
          }
        });
      }

      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create task",
        variant: "destructive",
      });
    },
  });

  // Update task mutation
  const updateTaskMutation = useMutation({
    mutationFn: async ({ id, taskData }: { id: string; taskData: any }) => {
      const response = await apiRequest("PATCH", `/api/tasks/${id}`, taskData);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Task updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      setIsEditModalOpen(false);
      setEditingTask(null);
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update task",
        variant: "destructive",
      });
    },
  });

  // Delete task mutation
  const deleteTaskMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/tasks/${id}`);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Task deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete task",
        variant: "destructive",
      });
    },
  });

  const resetNewTaskForm = () => {
    setNewTask({
      title: "",
      description: "",
      assignedUsers: "",
      status: "pending",
      notes: "",
      date: format(new Date(), "yyyy-MM-dd")
    });
  };

  const handleEditTask = (task: any) => {
    setEditingTask(task);

    // Parse assignedUsers JSON array and get the first user ID
    let assignedUserId = "";
    if (task.assignedUsers) {
      try {
        const assignedUsers = JSON.parse(task.assignedUsers);
        if (Array.isArray(assignedUsers) && assignedUsers.length > 0) {
          assignedUserId = assignedUsers[0];
        }
      } catch (error) {
        console.error("Error parsing assignedUsers:", error);
      }
    }

    setEditTask({
      title: task.title || "",
      description: task.description || "",
      assignedUsers: assignedUserId,
      status: task.status || "pending",
      notes: task.notes || "",
      date: task.date || format(new Date(), "yyyy-MM-dd")
    });
    setIsEditModalOpen(true);
  };

  const handleDeleteTask = async (id: string, createdBy: string) => {
    // Check permissions - only creator or admin can delete
    if (user?.role !== 'admin' && createdBy !== user?.id) {
      toast({
        title: "Permission Denied",
        description: "You can only delete tasks you created",
        variant: "destructive",
      });
      return;
    }

    if (window.confirm("Are you sure you want to delete this task?")) {
      deleteTaskMutation.mutate(id);
    }
  };

  const handleStatusChange = (task: any, newStatus: string) => {
    updateTaskMutation.mutate({
      id: task.id,
      taskData: { ...task, status: newStatus }
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4" />;
      case 'in-progress':
        return <Clock className="w-4 h-4" />;
      case 'pending':
        return <AlertCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-600/20 text-green-400 border-green-600/30';
      case 'in-progress':
        return 'bg-yellow-600/20 text-yellow-400 border-yellow-600/30';
      case 'pending':
        return 'bg-blue-600/20 text-blue-400 border-blue-600/30';
      default:
        return 'bg-gray-600/20 text-gray-300 border-gray-600/30';
    }
  };

  const getTasksForDate = (date: Date) => {
    if (!data?.tasks) return [];
    return data.tasks.filter((task: any) =>
      task.date === format(date, "yyyy-MM-dd")
    );
  };

  const getTasksForCurrentUser = () => {
    if (!data?.tasks || !user?.id) return [];
    return data.tasks.filter((task: any) => {
      if (!task.assignedUsers) return false;
      try {
        const assignedUsers = JSON.parse(task.assignedUsers);
        // Check if user is assigned to this task
        const isAssigned = Array.isArray(assignedUsers) && assignedUsers.includes(user.id);
        if (!isAssigned) return false;

        // Filter by current month
        const taskDate = new Date(task.date);
        const currentMonthValue = currentMonth.getMonth();
        const currentYear = currentMonth.getFullYear();
        return taskDate.getMonth() === currentMonthValue && taskDate.getFullYear() === currentYear;
      } catch {
        return false;
      }
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-rosae-black flex items-center justify-center">
        <div className="text-white text-lg">Loading...</div>
      </div>
    );
  }

  const tasks = data?.tasks || [];
  const currentUserTasks = getTasksForCurrentUser();

  return (
    <Layout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Task Management</h2>
            <p className="text-gray-400">Organize and track tasks with interactive calendar view</p>
          </div>
          <Button
            onClick={() => setIsAddModalOpen(true)}
            className="bg-rosae-red hover:bg-rosae-dark-red px-6 py-2 shadow-lg"
          >
            <Plus className="mr-2 w-4 h-4" />
            Add Task
          </Button>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="relative">
            <Input
              type="text"
              placeholder="Search tasks..."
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
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in-progress">In-progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>

          {/* Assigned filter removed as requested */}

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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Calendar View */}
          <div className="lg:col-span-2">
            <Card className="bg-rosae-dark-gray border-gray-600 h-full h-full h-full">
              <CardHeader className="pb-3">
                <CardTitle className="text-white flex items-center gap-2 text-lg">
                  <CalendarIcon className="w-5 h-5" />
                  {format(currentMonth, "MMMM yyyy")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => date && setSelectedDate(date)}
                  month={currentMonth}
                  onMonthChange={setCurrentMonth}
                  className="rounded-md border-0 bg-transparent text-white w-full"
                  classNames={{
                    months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
                    month: "space-y-3",
                    caption: "flex justify-center pt-1 relative items-center text-white",
                    caption_label: "text-sm font-medium text-white",
                    nav: "space-x-1 flex items-center",
                    nav_button: "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 text-white hover:bg-gray-700 rounded-md",
                    nav_button_previous: "absolute left-1",
                    nav_button_next: "absolute right-1",
                    table: "w-full border-collapse space-y-1",
                    head_row: "flex",
                    head_cell: "text-gray-400 rounded-md w-9 font-normal text-[0.8rem]",
                    row: "flex w-full mt-1",
                    cell: "text-center text-sm relative p-0 [&:has([aria-selected])]:bg-gray-700 first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                    day: "h-9 w-9 p-0 font-normal aria-selected:opacity-100 hover:bg-gray-700 rounded-md transition-colors",
                    day_selected: "bg-rosae-red text-white hover:bg-rosae-red hover:text-white focus:bg-rosae-red focus:text-white",
                    day_today: "bg-gray-600 text-white",
                    day_outside: "text-gray-500 opacity-50",
                    day_disabled: "text-gray-500 opacity-50",
                    day_range_middle: "aria-selected:bg-gray-700 aria-selected:text-white",
                    day_hidden: "invisible",
                  }}
                  components={{
                    DayContent: ({ date }) => {
                      const tasksForDay = getTasksForDate(date);
                      return (
                        <div className="relative w-full h-full flex items-center justify-center">
                          <span>{date.getDate()}</span>
                          {tasksForDay.length > 0 && (
                            <div className="absolute -top-1 -right-1 w-2 h-2 bg-rosae-red rounded-full"></div>
                          )}
                        </div>
                      );
                    },
                  }}
                />
              </CardContent>
            </Card>
          </div>

          {/* Task List for Selected Date */}
          <div>
            <Card className="bg-rosae-dark-gray border-gray-600 h-full h-full">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-base">
                  {format(selectedDate, "MMM dd, yyyy")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                {isTasksLoading ? (
                  <div className="flex items-center justify-center h-24 text-gray-400">
                    <div className="text-sm">Loading tasks...</div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {getTasksForDate(selectedDate).map((task: any) => (
                      <Card key={task.id} className="bg-gray-800 border-gray-700 hover:border-gray-600 transition-colors">
                        <CardContent className="p-3">
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <h4 className="text-sm font-semibold text-white mb-1 truncate">{task.title}</h4>
                              {task.description && (
                                <p className="text-xs text-gray-300 mb-2 line-clamp-1">{task.description}</p>
                              )}
                              <div className="flex items-center gap-2">
                                <Badge className={`${getStatusColor(task.status)} text-xs px-2 py-0.5`}>
                                  {getStatusIcon(task.status)}
                                  <span className="ml-1">{task.status}</span>
                                </Badge>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                              {(user?.role === 'admin' || user?.id === task.createdBy) && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleEditTask(task)}
                                    className="h-6 w-6 p-0 text-gray-400 hover:text-white hover:bg-gray-700"
                                  >
                                    <Edit className="w-3 h-3" />
                                  </Button>

                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleDeleteTask(task.id, task.createdBy)}
                                    className="h-6 w-6 p-0 text-gray-400 hover:text-red-400 hover:bg-red-900/20"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </>
                              )}

                              {user?.role === 'admin' && (
                                <Select
                                  value={task.status}
                                  onValueChange={(value) => handleStatusChange(task, value)}
                                >
                                  <SelectTrigger className="w-20 h-6 text-xs border-gray-600">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="pending">Pending</SelectItem>
                                    <SelectItem value="in-progress">In-progress</SelectItem>
                                    <SelectItem value="completed">Completed</SelectItem>
                                  </SelectContent>
                                </Select>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}

                    {getTasksForDate(selectedDate).length === 0 && (
                      <div className="text-center py-6 text-gray-400">
                        <CalendarIcon className="w-6 h-6 mx-auto mb-2 opacity-50" />
                        <p className="text-xs mb-3">No tasks for this date</p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setNewTask(prev => ({ ...prev, date: format(selectedDate, "yyyy-MM-dd") }));
                            setIsAddModalOpen(true);
                          }}
                          className="border-gray-600 text-gray-300 hover:bg-gray-700 text-xs"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add Task
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* My Tasks Section */}
        <Card className="bg-rosae-dark-gray border-gray-600 h-full h-full mt-4">
          <CardHeader className="pb-3">
            <CardTitle className="text-white flex items-center gap-2">
              <Users className="w-5 h-5" />
              My Tasks - {format(currentMonth, "MMMM yyyy")}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {currentUserTasks.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {currentUserTasks.map((task: any) => (
                  <Card key={task.id} className="bg-gray-800 border-gray-700 hover:border-gray-600 transition-colors">
                    <CardContent className="p-3">
                      <h4 className="text-sm font-semibold text-white mb-2 line-clamp-2">{task.title}</h4>
                      {task.description && (
                        <p className="text-xs text-gray-300 mb-2 line-clamp-2">{task.description}</p>
                      )}
                      <div className="flex items-center justify-between">
                        <Badge className={getStatusColor(task.status)}>
                          {getStatusIcon(task.status)}
                          <span className="ml-1 text-xs">{task.status}</span>
                        </Badge>
                        <span className="text-xs text-gray-400">{format(new Date(task.date), "MMM dd")}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-400">
                <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No tasks assigned to you for {format(currentMonth, "MMMM yyyy")}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Add Task Modal */}
        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogContent className="bg-rosae-dark-gray border-gray-600 h-full h-full text-white max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add Task</DialogTitle>
              <DialogDescription className="text-gray-400">
                Create a new task for the calendar
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  placeholder="Task title"
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  placeholder="Task description"
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="date">Date *</Label>
                <Input
                  id="date"
                  type="date"
                  value={newTask.date}
                  onChange={(e) => setNewTask({ ...newTask, date: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                />
              </div>

              <div>
                <Label htmlFor="assignedUsers">Assigned Employee</Label>
                <Select
                  value={newTask.assignedUsers}
                  onValueChange={(value) => setNewTask({ ...newTask, assignedUsers: value })}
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
                <Label htmlFor="status">Status</Label>
                <Select
                  value={newTask.status}
                  onValueChange={(value) => setNewTask({ ...newTask, status: value })}
                >
                  <SelectTrigger className="bg-gray-800 border-gray-600 text-white mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in-progress">In-progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={newTask.notes}
                  onChange={(e) => setNewTask({ ...newTask, notes: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  placeholder="Additional notes"
                  rows={2}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsAddModalOpen(false);
                  resetNewTaskForm();
                }}
                className="border-gray-600 text-gray-300 hover:bg-gray-700"
              >
                Cancel
              </Button>
              <Button
                onClick={() => addTaskMutation.mutate(newTask)}
                disabled={addTaskMutation.isPending || !newTask.title.trim() || !newTask.date}
                className="bg-rosae-red hover:bg-rosae-dark-red"
              >
                {addTaskMutation.isPending ? 'Creating...' : 'Create Task'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Task Modal */}
        <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
          <DialogContent className="bg-rosae-dark-gray border-gray-600 h-full h-full text-white max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Task</DialogTitle>
              <DialogDescription className="text-gray-400">
                Update task details
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-title">Title *</Label>
                <Input
                  id="edit-title"
                  value={editTask.title}
                  onChange={(e) => setEditTask({ ...editTask, title: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                />
              </div>

              <div>
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={editTask.description}
                  onChange={(e) => setEditTask({ ...editTask, description: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="edit-date">Date *</Label>
                <Input
                  id="edit-date"
                  type="date"
                  value={editTask.date}
                  onChange={(e) => setEditTask({ ...editTask, date: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                />
              </div>

              <div>
                <Label htmlFor="edit-assignedUsers">Assigned Users</Label>
                <Select
                  value={editTask.assignedUsers}
                  onValueChange={(value) => setEditTask({ ...editTask, assignedUsers: value })}
                >
                  <SelectTrigger className="bg-gray-800 border-gray-600 text-white mt-1">
                    <SelectValue placeholder="Select users" />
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
                <Label htmlFor="edit-status">Status</Label>
                <Select
                  value={editTask.status}
                  onValueChange={(value) => setEditTask({ ...editTask, status: value })}
                >
                  <SelectTrigger className="bg-gray-800 border-gray-600 text-white mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in-progress">In-progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="edit-notes">Notes</Label>
                <Textarea
                  id="edit-notes"
                  value={editTask.notes}
                  onChange={(e) => setEditTask({ ...editTask, notes: e.target.value })}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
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
                onClick={() => updateTaskMutation.mutate({
                  id: editingTask.id,
                  taskData: editTask
                })}
                disabled={updateTaskMutation.isPending || !editTask.title.trim() || !editTask.date}
                className="bg-rosae-red hover:bg-rosae-dark-red"
              >
                {updateTaskMutation.isPending ? 'Updating...' : 'Update Task'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
