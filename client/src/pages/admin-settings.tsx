import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Sidebar } from "@/components/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Plus, X, Edit, Save, Loader2 } from "lucide-react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const settingSchema = z.object({
  name: z.string().min(1, "Name is required"),
});

export default function AdminSettings() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();
  const [activeTab, setActiveTab] = useState("general");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<{type: string, index: number, value: string} | null>(null);
  const [editingTheater, setEditingTheater] = useState<string | null>(null);
  const [editingTimeSlot, setEditingTimeSlot] = useState<string | null>(null);
  const [editingExpenseCategory, setEditingExpenseCategory] = useState<string | null>(null);
  const [editingExpenseCreator, setEditingExpenseCreator] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  
  // State for each setting type
  const [theatres, setTheatres] = useState<string[]>([]);
  const [editingTheaterIndex, setEditingTheaterIndex] = useState<number | null>(null);
  const [editingTheaterName, setEditingTheaterName] = useState<string>("");

  const [timeSlots, setTimeSlots] = useState<string[]>([]);
  const [editingTimeSlotIndex, setEditingTimeSlotIndex] = useState<number | null>(null);
  const [editingTimeSlotName, setEditingTimeSlotName] = useState<string>("");

  const [expenseCategories, setExpenseCategories] = useState<string[]>([]);
  const [editingExpenseCategoryIndex, setEditingExpenseCategoryIndex] = useState<number | null>(null);
  const [editingExpenseCategoryName, setEditingExpenseCategoryName] = useState<string>("");

  const [expenseCreators, setExpenseCreators] = useState<string[]>([]);
  const [editingExpenseCreatorIndex, setEditingExpenseCreatorIndex] = useState<number | null>(null);
  const [editingExpenseCreatorName, setEditingExpenseCreatorName] = useState<string>("");

  const [generalSettings, setGeneralSettings] = useState({
    theaterName: 'ROSAE Theatre',
    contactEmail: 'contact@rosaetheatre.com',
    phoneNumber: '+1 (555) 123-4567',
    address: '123 Broadway Ave, New York, NY 10001',
    enableNotifications: true,
  });

  const [bookingSettings, setBookingSettings] = useState({
    advanceBookingDays: 30,
    maxTicketsPerBooking: 10,
    enableOnlineBooking: true,
    showSeatMap: true,
  });

  const [integrationSettings, setIntegrationSettings] = useState<any>({});
  const [integrations, setIntegrations] = useState<string[]>([]);
  const [editingIntegrationIndex, setEditingIntegrationIndex] = useState<number | null>(null);
  const [editingIntegrationName, setEditingIntegrationName] = useState<string>("");
  
  // Fetch configuration from API
  const { data: configData, isLoading: isConfigLoading, error: configError } = useQuery({
    queryKey: ["/api/config"],
    enabled: user?.role === 'admin' || user?.role === 'employee',
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/config");
      return await res.json();
    },
  });

  // Handle config errors with useEffect
  useEffect(() => {
    if (configError) {
      if (isUnauthorizedError(configError)) {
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
      toast({
        title: "Error",
        description: (configError as any).message || "Failed to fetch configuration",
        variant: "destructive",
      });
    }
  }, [configError, toast]);
  
  // Update configuration when data is fetched
  useEffect(() => {
    if (configData) {
      setTheatres(configData.theatres || []);
      setTimeSlots(configData.timeSlots || []);
      setExpenseCategories(configData.expenseCategories || []);
      setExpenseCreators(configData.expenseCreators || []);
      setIntegrations(configData.integrations || []);
      setGeneralSettings(configData.generalSettings || {
        theaterName: 'ROSAE Theatre',
        contactEmail: 'contact@rosaetheatre.com',
        phoneNumber: '+1 (555) 123-4567',
        address: '123 Broadway Ave, New York, NY 10001',
        enableNotifications: true,
      });
      setBookingSettings(configData.bookingSettings || {
        advanceBookingDays: 30,
        maxTicketsPerBooking: 10,
        enableOnlineBooking: true,
        showSeatMap: true,
      });
      setIntegrationSettings(configData.integrationSettings || {});
    }
  }, [configData]);
  
  // Mutation to update configuration
  const updateConfigMutation = useMutation({
    mutationFn: async (data: { theatres: string[], timeSlots: string[], expenseCategories: string[], expenseCreators: string[], integrations: string[], generalSettings?: any, bookingSettings?: any, integrationSettings?: any }) => {
      const res = await apiRequest("POST", "/api/config", data);
      return await res.json();
    },
    onSuccess: (data) => {
       // Update local state with the returned data
        setTheatres(data.theatres || []);
        setTimeSlots(data.timeSlots || []);
        setExpenseCategories(data.expenseCategories || []);
        setExpenseCreators(data.expenseCreators || []);
        setIntegrations(data.integrations || []);
        setGeneralSettings(data.generalSettings || generalSettings);
        setBookingSettings(data.bookingSettings || bookingSettings);
        setIntegrationSettings(data.integrationSettings || {});

      toast({
        title: "Success",
        description: "Configuration updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/config"] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Error",
        description: error.message || "Failed to update configuration",
        variant: "destructive",
      });
    },
  });
  
  // Form for adding new items
  const form = useForm({
    resolver: zodResolver(settingSchema),
    defaultValues: {
      name: "",
    },
  });

  // Redirect to home if not authenticated or not admin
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
    
    // Check if user is admin or employee
    const isAdmin = user?.role === "admin" || (user as any)?.email === "admin@rosae.com";
    const isEmployee = user?.role === "employee";
    if (!isLoading && isAuthenticated && !isAdmin && !isEmployee) {
      toast({
        title: "Access Denied",
        description: "You don't have permission to access this page",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 500);
    }
  }, [isAuthenticated, isLoading, toast, user]);

  const handleAddItem = (data: { name: string }) => {
    const { name } = data;

    // Add to the appropriate list based on active tab
    let updatedConfig: any = { theatres, timeSlots, expenseCategories, expenseCreators, integrations, generalSettings, bookingSettings, integrationSettings };

    switch (activeTab) {
      case "theaters":
        const updatedTheaters = [...theatres, name];
        setTheatres(updatedTheaters);
        updatedConfig.theatres = updatedTheaters;
        break;
      case "timeSlots":
        const updatedTimeSlots = [...timeSlots, name];
        setTimeSlots(updatedTimeSlots);
        updatedConfig.timeSlots = updatedTimeSlots;
        break;
      case "expenseCategories":
        const updatedExpenseCategories = [...expenseCategories, name];
        setExpenseCategories(updatedExpenseCategories);
        updatedConfig.expenseCategories = updatedExpenseCategories;
        break;
      case "expenseCreators":
        const updatedExpenseCreators = [...expenseCreators, name];
        setExpenseCreators(updatedExpenseCreators);
        updatedConfig.expenseCreators = updatedExpenseCreators;
        break;
      case "integrations":
        const updatedIntegrations = [...integrations, name];
        setIntegrations(updatedIntegrations);
        updatedConfig.integrations = updatedIntegrations;
        break;
    }

    // Update configuration on the server
    updateConfigMutation.mutate(updatedConfig);

    // Close dialog and reset form
    setIsAddDialogOpen(false);
    form.reset();
  };

  const handleDeleteItem = (type: string, index: number) => {
    let updatedConfig: any = { theatres, timeSlots, expenseCategories, expenseCreators, integrations, generalSettings, bookingSettings, integrationSettings };

    switch (type) {
      case "theaters":
        const updatedTheaters = theatres.filter((_, i) => i !== index);
        setTheatres(updatedTheaters);
        updatedConfig.theatres = updatedTheaters;
        break;
      case "timeSlots":
        const updatedTimeSlots = timeSlots.filter((_, i) => i !== index);
        setTimeSlots(updatedTimeSlots);
        updatedConfig.timeSlots = updatedTimeSlots;
        break;
      case "expenseCategories":
        const updatedExpenseCategories = expenseCategories.filter((_, i) => i !== index);
        setExpenseCategories(updatedExpenseCategories);
        updatedConfig.expenseCategories = updatedExpenseCategories;
        break;
      case "expenseCreators":
        const updatedExpenseCreators = expenseCreators.filter((_, i) => i !== index);
        setExpenseCreators(updatedExpenseCreators);
        updatedConfig.expenseCreators = updatedExpenseCreators;
        break;
      case "integrations":
        const updatedIntegrations = integrations.filter((_, i) => i !== index);
        setIntegrations(updatedIntegrations);
        updatedConfig.integrations = updatedIntegrations;
        break;
    }

    // Update configuration on the server
    updateConfigMutation.mutate(updatedConfig);
  };

  const handleEditTheater = (newName: string) => {
    if (!editingTheater) return;
    const index = theatres.indexOf(editingTheater);
    if (index === -1) return;
    const updatedTheaters = [...theatres];
    updatedTheaters[index] = newName;
    setTheatres(updatedTheaters);
    const updatedConfig = { theatres: updatedTheaters, timeSlots, expenseCategories, expenseCreators, integrations, generalSettings, bookingSettings, integrationSettings };
    updateConfigMutation.mutate(updatedConfig);
    setEditingTheater(null);
    setEditValue("");
  };

  const handleEditTimeSlot = (newName: string) => {
    if (!editingTimeSlot) return;
    const index = timeSlots.indexOf(editingTimeSlot);
    if (index === -1) return;
    const updatedTimeSlots = [...timeSlots];
    updatedTimeSlots[index] = newName;
    setTimeSlots(updatedTimeSlots);
    const updatedConfig = { theatres, timeSlots: updatedTimeSlots, expenseCategories, expenseCreators, integrations, generalSettings, bookingSettings, integrationSettings };
    updateConfigMutation.mutate(updatedConfig);
    setEditingTimeSlot(null);
    setEditValue("");
  };

  const handleEditExpenseCategory = (newName: string) => {
    if (!editingExpenseCategory) return;
    const index = expenseCategories.indexOf(editingExpenseCategory);
    if (index === -1) return;
    const updatedExpenseCategories = [...expenseCategories];
    updatedExpenseCategories[index] = newName;
    setExpenseCategories(updatedExpenseCategories);
    const updatedConfig = { theatres, timeSlots, expenseCategories: updatedExpenseCategories, expenseCreators, integrations, generalSettings, bookingSettings, integrationSettings };
    updateConfigMutation.mutate(updatedConfig);
    setEditingExpenseCategory(null);
    setEditValue("");
  };

  const handleEditExpenseCreator = (newName: string) => {
    if (!editingExpenseCreator) return;
    const index = expenseCreators.indexOf(editingExpenseCreator);
    if (index === -1) return;
    const updatedExpenseCreators = [...expenseCreators];
    updatedExpenseCreators[index] = newName;
    setExpenseCreators(updatedExpenseCreators);
    const updatedConfig = { theatres, timeSlots, expenseCategories, expenseCreators: updatedExpenseCreators, integrations, generalSettings, bookingSettings, integrationSettings };
    updateConfigMutation.mutate(updatedConfig);
    setEditingExpenseCreator(null);
    setEditValue("");
  };

  const handleEditIntegration = (newName: string) => {
    if (editingIntegrationIndex === null) return;
    const updatedIntegrations = [...integrations];
    updatedIntegrations[editingIntegrationIndex] = newName;
    setIntegrations(updatedIntegrations);
    const updatedConfig = { theatres, timeSlots, expenseCategories, expenseCreators, integrations: updatedIntegrations, generalSettings, bookingSettings, integrationSettings };
    updateConfigMutation.mutate(updatedConfig);
    setEditingIntegrationIndex(null);
    setEditValue("");
  };

  if (isLoading || isConfigLoading) {
    return (
      <div className="min-h-screen bg-rosae-black flex items-center justify-center">
        <div className="text-white text-lg flex items-center">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading...
        </div>
      </div>
    );
  }
  
  if (configError) {
    return (
      <div className="flex min-h-screen bg-rosae-black">
        <Sidebar />
        <div className="flex-1 p-6">
          <div className="bg-rosae-dark-gray border border-gray-600 rounded-lg p-6 text-white">
            <h2 className="text-2xl font-bold mb-4">Error Loading Configuration</h2>
            <p className="text-gray-300 mb-4">There was a problem loading the configuration data.</p>
            <Button
              onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/config"] })}
              className="bg-rosae-red hover:bg-rosae-dark-red"
            >
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-rosae-black">
      <Sidebar />
      <div className="flex-1">
        <div className="p-6">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold text-white">Admin Settings</h2>
              <p className="text-gray-400">Manage theater settings and configurations</p>
            </div>
          </div>
          
          <Card className="bg-rosae-dark-gray border-gray-600">
            <CardContent className="p-6">
              <Tabs defaultValue="theaters" value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="bg-gray-800 border-gray-600">
                  <TabsTrigger value="theaters" className="data-[state=active]:bg-rosae-red">Theaters</TabsTrigger>
                  <TabsTrigger value="timeSlots" className="data-[state=active]:bg-rosae-red">Time Slots</TabsTrigger>
                  <TabsTrigger value="expenseCategories" className="data-[state=active]:bg-rosae-red">Expense Categories</TabsTrigger>
                  <TabsTrigger value="expenseCreators" className="data-[state=active]:bg-rosae-red">Expense Creators</TabsTrigger>
                  <TabsTrigger value="integrations" className="data-[state=active]:bg-rosae-red">Integrations</TabsTrigger>
                </TabsList>
                

                <TabsContent value="theaters" className="mt-6">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-semibold text-white">Theater Names</h3>
                    <Dialog open={isAddDialogOpen && activeTab === "theaters"} onOpenChange={(open) => setIsAddDialogOpen(open)}>
                      <DialogTrigger asChild>
                        <Button className="bg-rosae-red hover:bg-rosae-dark-red">
                          <Plus className="mr-2 w-4 h-4" />
                          Add Theater
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="bg-gray-800 border-gray-600 text-white">
                        <DialogHeader>
                          <DialogTitle className="text-white">Add New Theater</DialogTitle>
                          <DialogDescription className="text-gray-400">Enter the theater name and click Save.</DialogDescription>
                        </DialogHeader>
                        <Form {...form}>
                          <form onSubmit={form.handleSubmit(handleAddItem)} className="space-y-4">
                            <FormField
                              control={form.control}
                              name="name"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-gray-300">Theater Name</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="Enter theater name"
                                      className="bg-gray-700 border-gray-600 text-white"
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <div className="flex justify-end">
                              <Button type="submit" className="bg-rosae-red hover:bg-rosae-dark-red">
                                Save
                              </Button>
                            </div>
                          </form>
                        </Form>
                      </DialogContent>
                    </Dialog>

                    {/* Edit Theater Dialog */}
                    <Dialog open={editingTheater !== null} onOpenChange={(open) => { if (!open) { setEditingTheater(null); setEditValue(""); } }}>
                      <DialogContent className="bg-gray-800 border-gray-600 text-white">
                        <DialogHeader>
                          <DialogTitle className="text-white">Edit Theater</DialogTitle>
                          <DialogDescription className="text-gray-400">Update the theater name and click Save.</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label className="text-gray-300">Theater Name</Label>
                            <Input
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="bg-gray-700 border-gray-600 text-white mt-1"
                              placeholder="Enter theater name"
                            />
                          </div>
                          <div className="flex justify-end">
                            <Button onClick={() => handleEditTheater(editValue)} className="bg-rosae-red hover:bg-rosae-dark-red">
                              Save
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {theatres.map((theater, index) => (
                      <div key={index} className="flex items-center justify-between bg-gray-700 p-3 rounded-md">
                        <span className="text-white">{theater}</span>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => { setEditingTheater(theater); setEditValue(theater); }}
                            className="text-gray-400 hover:text-white hover:bg-gray-600"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteItem("theaters", index)}
                            className="text-gray-400 hover:text-white hover:bg-gray-600"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
                
                <TabsContent value="timeSlots" className="mt-6">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-semibold text-white">Time Slots</h3>
                    <Dialog open={isAddDialogOpen && activeTab === "timeSlots"} onOpenChange={(open) => setIsAddDialogOpen(open)}>
                      <DialogTrigger asChild>
                        <Button className="bg-rosae-red hover:bg-rosae-dark-red">
                          <Plus className="mr-2 w-4 h-4" />
                          Add Time Slot
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="bg-gray-800 border-gray-600 text-white">
                        <DialogHeader>
                          <DialogTitle className="text-white">Add New Time Slot</DialogTitle>
                          <DialogDescription className="text-gray-400">Enter a time slot like 10:00-13:00 and click Save.</DialogDescription>
                        </DialogHeader>
                        <Form {...form}>
                          <form onSubmit={form.handleSubmit(handleAddItem)} className="space-y-4">
                            <FormField
                              control={form.control}
                              name="name"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-gray-300">Time Slot</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="Enter time slot (e.g., 10:00 AM - 12:00 PM)"
                                      className="bg-gray-700 border-gray-600 text-white"
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <div className="flex justify-end">
                              <Button type="submit" className="bg-rosae-red hover:bg-rosae-dark-red">
                                Save
                              </Button>
                            </div>
                          </form>
                        </Form>
                      </DialogContent>
                    </Dialog>

                    {/* Edit Time Slot Dialog */}
                    <Dialog open={editingTimeSlot !== null} onOpenChange={(open) => { if (!open) { setEditingTimeSlot(null); setEditValue(""); } }}>
                      <DialogContent className="bg-gray-800 border-gray-600 text-white">
                        <DialogHeader>
                          <DialogTitle className="text-white">Edit Time Slot</DialogTitle>
                          <DialogDescription className="text-gray-400">Update the time slot and click Save.</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label className="text-gray-300">Time Slot</Label>
                            <Input
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="bg-gray-700 border-gray-600 text-white mt-1"
                              placeholder="Enter time slot (e.g., 10:00 AM - 12:00 PM)"
                            />
                          </div>
                          <div className="flex justify-end">
                            <Button onClick={() => handleEditTimeSlot(editValue)} className="bg-rosae-red hover:bg-rosae-dark-red">
                              Save
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {timeSlots.map((timeSlot, index) => (
                      <div key={index} className="flex items-center justify-between bg-gray-700 p-3 rounded-md">
                        <span className="text-white">{timeSlot}</span>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => { setEditingTimeSlot(timeSlot); setEditValue(timeSlot); }}
                            className="text-gray-400 hover:text-white hover:bg-gray-600"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteItem("timeSlots", index)}
                            className="text-gray-400 hover:text-white hover:bg-gray-600"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
                
                <TabsContent value="expenseCategories" className="mt-6">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-semibold text-white">Expense Categories</h3>
                    <Dialog open={isAddDialogOpen && activeTab === "expenseCategories"} onOpenChange={(open) => setIsAddDialogOpen(open)}>
                      <DialogTrigger asChild>
                        <Button className="bg-rosae-red hover:bg-rosae-dark-red">
                          <Plus className="mr-2 w-4 h-4" />
                          Add Category
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="bg-gray-800 border-gray-600 text-white">
                        <DialogHeader>
                          <DialogTitle className="text-white">Add New Expense Category</DialogTitle>
                          <DialogDescription className="text-gray-400">Enter an expense category name and click Save.</DialogDescription>
                        </DialogHeader>
                        <Form {...form}>
                          <form onSubmit={form.handleSubmit(handleAddItem)} className="space-y-4">
                            <FormField
                              control={form.control}
                              name="name"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-gray-300">Category Name</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="Enter category name"
                                      className="bg-gray-700 border-gray-600 text-white"
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <div className="flex justify-end">
                              <Button type="submit" className="bg-rosae-red hover:bg-rosae-dark-red">
                                Save
                              </Button>
                            </div>
                          </form>
                        </Form>
                      </DialogContent>
                    </Dialog>

                    {/* Edit Expense Category Dialog */}
                    <Dialog open={editingExpenseCategory !== null} onOpenChange={(open) => { if (!open) { setEditingExpenseCategory(null); setEditValue(""); } }}>
                      <DialogContent className="bg-gray-800 border-gray-600 text-white">
                        <DialogHeader>
                          <DialogTitle className="text-white">Edit Expense Category</DialogTitle>
                          <DialogDescription className="text-gray-400">Update the category name and click Save.</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label className="text-gray-300">Category Name</Label>
                            <Input
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="bg-gray-700 border-gray-600 text-white mt-1"
                              placeholder="Enter category name"
                            />
                          </div>
                          <div className="flex justify-end">
                            <Button onClick={() => handleEditExpenseCategory(editValue)} className="bg-rosae-red hover:bg-rosae-dark-red">
                              Save
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {expenseCategories.map((category, index) => (
                      <div key={index} className="flex items-center justify-between bg-gray-700 p-3 rounded-md">
                        <span className="text-white">{category}</span>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => { setEditingExpenseCategory(category); setEditValue(category); }}
                            className="text-gray-400 hover:text-white hover:bg-gray-600"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteItem("expenseCategories", index)}
                            className="text-gray-400 hover:text-white hover:bg-gray-600"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
                
                <TabsContent value="expenseCreators" className="mt-6">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-semibold text-white">Expense Creators</h3>
                    <Dialog open={isAddDialogOpen && activeTab === "expenseCreators"} onOpenChange={(open) => setIsAddDialogOpen(open)}>
                      <DialogTrigger asChild>
                        <Button className="bg-rosae-red hover:bg-rosae-dark-red">
                          <Plus className="mr-2 w-4 h-4" />
                          Add Creator
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="bg-gray-800 border-gray-600 text-white">
                        <DialogHeader>
                          <DialogTitle className="text-white">Add New Expense Creator</DialogTitle>
                          <DialogDescription className="text-gray-400">Enter an expense creator name and click Save.</DialogDescription>
                        </DialogHeader>
                        <Form {...form}>
                          <form onSubmit={form.handleSubmit(handleAddItem)} className="space-y-4">
                            <FormField
                              control={form.control}
                              name="name"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-gray-300">Creator Name</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="Enter creator name"
                                      className="bg-gray-700 border-gray-600 text-white"
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <div className="flex justify-end">
                              <Button type="submit" className="bg-rosae-red hover:bg-rosae-dark-red">
                                Save
                              </Button>
                            </div>
                          </form>
                        </Form>
                      </DialogContent>
                    </Dialog>

                    {/* Edit Expense Creator Dialog */}
                    <Dialog open={editingExpenseCreator !== null} onOpenChange={(open) => { if (!open) { setEditingExpenseCreator(null); setEditValue(""); } }}>
                      <DialogContent className="bg-gray-800 border-gray-600 text-white">
                        <DialogHeader>
                          <DialogTitle className="text-white">Edit Expense Creator</DialogTitle>
                          <DialogDescription className="text-gray-400">Update the creator name and click Save.</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label className="text-gray-300">Creator Name</Label>
                            <Input
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="bg-gray-700 border-gray-600 text-white mt-1"
                              placeholder="Enter creator name"
                            />
                          </div>
                          <div className="flex justify-end">
                            <Button onClick={() => handleEditExpenseCreator(editValue)} className="bg-rosae-red hover:bg-rosae-dark-red">
                              Save
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {expenseCreators.map((creator, index) => (
                      <div key={index} className="flex items-center justify-between bg-gray-700 p-3 rounded-md">
                        <span className="text-white">{creator}</span>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => { setEditingExpenseCreator(creator); setEditValue(creator); }}
                            className="text-gray-400 hover:text-white hover:bg-gray-600"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteItem("expenseCreators", index)}
                            className="text-gray-400 hover:text-white hover:bg-gray-600"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="integrations" className="mt-6">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-semibold text-white">Integrations</h3>
                    <Dialog open={isAddDialogOpen && activeTab === "integrations"} onOpenChange={(open) => setIsAddDialogOpen(open)}>
                      <DialogTrigger asChild>
                        <Button className="bg-rosae-red hover:bg-rosae-dark-red">
                          <Plus className="mr-2 w-4 h-4" />
                          Add Integration
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="bg-gray-800 border-gray-600 text-white">
                        <DialogHeader>
                          <DialogTitle className="text-white">Add New Integration</DialogTitle>
                          <DialogDescription className="text-gray-400">Enter an integration name and click Save.</DialogDescription>
                        </DialogHeader>
                        <Form {...form}>
                          <form onSubmit={form.handleSubmit(handleAddItem)} className="space-y-4">
                            <FormField
                              control={form.control}
                              name="name"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-gray-300">Integration Name</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="Enter integration name"
                                      className="bg-gray-700 border-gray-600 text-white"
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <div className="flex justify-end">
                              <Button type="submit" className="bg-rosae-red hover:bg-rosae-dark-red">
                                Save
                              </Button>
                            </div>
                          </form>
                        </Form>
                      </DialogContent>
                    </Dialog>

                    {/* Edit Integration Dialog */}
                    <Dialog open={editingIntegrationIndex !== null} onOpenChange={(open) => { if (!open) { setEditingIntegrationIndex(null); setEditValue(""); } }}>
                      <DialogContent className="bg-gray-800 border-gray-600 text-white">
                        <DialogHeader>
                          <DialogTitle className="text-white">Edit Integration</DialogTitle>
                          <DialogDescription className="text-gray-400">Update the integration name and click Save.</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label className="text-gray-300">Integration Name</Label>
                            <Input
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="bg-gray-700 border-gray-600 text-white mt-1"
                              placeholder="Enter integration name"
                            />
                          </div>
                          <div className="flex justify-end">
                            <Button onClick={() => handleEditIntegration(editValue)} className="bg-rosae-red hover:bg-rosae-dark-red">
                              Save
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {integrations.map((integration, index) => (
                      <div key={index} className="flex items-center justify-between bg-gray-700 p-3 rounded-md">
                        <span className="text-white">{integration}</span>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => { setEditingIntegrationIndex(index); setEditValue(integration); }}
                            className="text-gray-400 hover:text-white hover:bg-gray-600"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteItem("integrations", index)}
                            className="text-gray-400 hover:text-white hover:bg-gray-600"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}