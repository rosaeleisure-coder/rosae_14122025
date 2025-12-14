import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, Filter, Edit, Trash2, X, Upload, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface Cake {
  id: string; // Changed from number to string (UUID)
  name: string;
  description: string;
  price: number;
  images: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const cakeFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name is too long"),
  description: z.string().min(1, "Description is required").max(500, "Description is too long"),
  price: z.coerce.number().min(0, "Price must be positive"),
  isActive: z.boolean().default(true),
});

type CakeFormValues = z.infer<typeof cakeFormSchema>;

export function CakesTab() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editingCake, setEditingCake] = useState<Cake | null>(null);
  const [deletingCake, setDeletingCake] = useState<Cake | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const form = useForm<CakeFormValues>({
    resolver: zodResolver(cakeFormSchema),
    defaultValues: {
      name: "",
      description: "",
      price: 0,
      isActive: true,
    },
  });

  const { data: cakes = [], isLoading } = useQuery<Cake[]>({
    queryKey: ["/api/cdl/cakes"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/cdl/cakes");
      const data = await res.json();
      return data.map((cake: any) => ({
        ...cake,
        id: String(cake.id), // Ensure ID is string
        images: typeof cake.images === 'string' ? JSON.parse(cake.images) : cake.images || [],
        isActive: Boolean(cake.isActive), // Normalize isActive to boolean
      }));
    },
    staleTime: 0, // Always refetch when invalidated
    refetchOnMount: true,
  });

  const createMutation = useMutation({
    mutationFn: async (data: CakeFormValues & { images: string[] }) => {
      const res = await apiRequest("POST", "/api/cdl/cakes", {
        ...data,
        images: JSON.stringify(data.images),
      });
      return await res.json();
    },
    onSuccess: async () => {
      // Invalidate and immediately refetch
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/cakes"] });
      await queryClient.refetchQueries({ queryKey: ["/api/cdl/cakes"] });
      toast({
        title: "Success",
        description: "Cake created successfully",
      });
      handleCloseModal();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create cake",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: CakeFormValues & { images: string[] } }) => {
      const res = await apiRequest("PATCH", `/api/cdl/cakes/${id}`, {
        ...data,
        images: JSON.stringify(data.images),
      });
      return await res.json();
    },
    onSuccess: async () => {
      // Invalidate and immediately refetch
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/cakes"] });
      await queryClient.refetchQueries({ queryKey: ["/api/cdl/cakes"] });
      toast({
        title: "Success",
        description: "Cake updated successfully",
      });
      handleCloseModal();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update cake",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/cdl/cakes/${id}`);
      return await res.json();
    },
    onSuccess: async () => {
      // Invalidate and immediately refetch
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/cakes"] });
      await queryClient.refetchQueries({ queryKey: ["/api/cdl/cakes"] });
      toast({
        title: "Success",
        description: "Cake deactivated successfully",
      });
      setIsDeleteDialogOpen(false);
      setDeletingCake(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to deactivate cake",
        variant: "destructive",
      });
    },
  });

  const handleAddCake = () => {
    setEditingCake(null);
    setImageFiles([]);
    setImagePreviews([]);
    setExistingImages([]);
    form.reset({
      name: "",
      description: "",
      price: 0,
      isActive: true,
    });
    setIsAddEditModalOpen(true);
  };

  const handleEditCake = (cake: Cake) => {
    setEditingCake(cake);
    setImageFiles([]);
    setImagePreviews([]);
    setExistingImages(cake.images || []);
    form.reset({
      name: cake.name,
      description: cake.description,
      price: cake.price,
      isActive: cake.isActive,
    });
    setIsAddEditModalOpen(true);
  };

  const handleDeleteCake = (cake: Cake) => {
    setDeletingCake(cake);
    setIsDeleteDialogOpen(true);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const totalImages = existingImages.length + imageFiles.length + files.length;

    if (totalImages > 5) {
      toast({
        title: "Too many images",
        description: "You can upload a maximum of 5 images",
        variant: "destructive",
      });
      return;
    }

    setImageFiles((prev) => [...prev, ...files]);

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews((prev) => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoveNewImage = (index: number) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRemoveExistingImage = (index: number) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  const uploadImages = async (): Promise<string[]> => {
    if (imageFiles.length === 0) return [];

    setIsUploading(true);
    const uploadedUrls: string[] = [];

    try {
      const formData = new FormData();
      imageFiles.forEach((file) => {
        formData.append("images", file);
      });

      const res = await apiRequest("POST", "/api/cdl/upload/multiple", formData, {
        headers: {},
      });

      const data = await res.json();
      if (data.success && data.files) {
        uploadedUrls.push(...data.files.map((f: any) => f.url));
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to upload images",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsUploading(false);
    }

    return uploadedUrls;
  };

  const handleSubmit = async (values: CakeFormValues) => {
    try {
      const uploadedUrls = await uploadImages();
      const allImages = [...existingImages, ...uploadedUrls];

      if (allImages.length === 0) {
        toast({
          title: "No images",
          description: "Please add at least one image",
          variant: "destructive",
        });
        return;
      }

      const dataToSubmit = {
        ...values,
        images: allImages,
      };

      if (editingCake) {
        updateMutation.mutate({ id: editingCake.id, data: dataToSubmit });
      } else {
        createMutation.mutate(dataToSubmit);
      }
    } catch (error) {
      // Error already handled in uploadImages
    }
  };

  const handleCloseModal = () => {
    setIsAddEditModalOpen(false);
    setEditingCake(null);
    setImageFiles([]);
    setImagePreviews([]);
    setExistingImages([]);
    form.reset();
  };

  const filteredCakes = cakes.filter((cake) => {
    const matchesSearch = cake.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cake.description.toLowerCase().includes(searchQuery.toLowerCase());
    // Ensure isActive is properly compared as boolean
    const isActive = Boolean(cake.isActive);
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && isActive) ||
      (statusFilter === "inactive" && !isActive);
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Cakes Management</h2>
          <p className="text-sm text-muted-foreground">Manage your cake collection</p>
        </div>
        <Button onClick={handleAddCake}>
          <Plus className="mr-2 h-4 w-4" />
          Add Cake
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search cakes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={(value: any) => setStatusFilter(value)}>
          <SelectTrigger className="w-[180px]">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[200px]">Images</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-[120px]">Price</TableHead>
                <TableHead className="w-[100px]">Status</TableHead>
                <TableHead className="w-[120px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : filteredCakes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No cakes found
                  </TableCell>
                </TableRow>
              ) : (
                filteredCakes.map((cake) => (
                  <TableRow key={cake.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {cake.images.length > 0 ? (
                          <>
                            <div className="flex -space-x-2">
                              {cake.images.slice(0, 3).map((img, idx) => (
                                <img
                                  key={idx}
                                  src={img}
                                  alt={`${cake.name} ${idx + 1}`}
                                  className="h-10 w-10 rounded-md object-cover border-2 border-background"
                                />
                              ))}
                            </div>
                            {cake.images.length > 3 && (
                              <Badge variant="secondary" className="text-xs">
                                +{cake.images.length - 3}
                              </Badge>
                            )}
                          </>
                        ) : (
                          <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center">
                            <ImageIcon className="h-5 w-5 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{cake.name}</TableCell>
                    <TableCell className="max-w-[300px] truncate">{cake.description}</TableCell>
                    <TableCell>₹{cake.price.toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge variant={cake.isActive ? "default" : "secondary"}>
                        {cake.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditCake(cake)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteCake(cake)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isAddEditModalOpen} onOpenChange={setIsAddEditModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingCake ? "Edit Cake" : "Add New Cake"}</DialogTitle>
            <DialogDescription>
              {editingCake
                ? "Update the cake details below"
                : "Fill in the details to create a new cake"}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter cake name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter cake description"
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price (₹)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-4">
                <FormLabel>Images (1-5 images)</FormLabel>
                
                {(existingImages.length > 0 || imagePreviews.length > 0) && (
                  <div className="grid grid-cols-5 gap-3">
                    {existingImages.map((img, idx) => (
                      <div key={`existing-${idx}`} className="relative group">
                        <img
                          src={img}
                          alt={`Existing ${idx + 1}`}
                          className="h-20 w-20 rounded-md object-cover border"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => handleRemoveExistingImage(idx)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                    {imagePreviews.map((preview, idx) => (
                      <div key={`preview-${idx}`} className="relative group">
                        <img
                          src={preview}
                          alt={`Preview ${idx + 1}`}
                          className="h-20 w-20 rounded-md object-cover border"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => handleRemoveNewImage(idx)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {existingImages.length + imageFiles.length < 5 && (
                  <div>
                    <Input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageSelect}
                      className="cursor-pointer"
                    />
                    <p className="text-xs text-muted-foreground mt-2">
                      {existingImages.length + imageFiles.length}/5 images selected
                    </p>
                  </div>
                )}
              </div>

              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Active Status</FormLabel>
                      <p className="text-sm text-muted-foreground">
                        Make this cake visible to customers
                      </p>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={handleCloseModal}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isUploading || createMutation.isPending || updateMutation.isPending}
                >
                  {isUploading
                    ? "Uploading..."
                    : editingCake
                    ? updateMutation.isPending
                      ? "Updating..."
                      : "Update Cake"
                    : createMutation.isPending
                    ? "Creating..."
                    : "Create Cake"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{deletingCake?.name}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingCake(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingCake && deleteMutation.mutate(deletingCake.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
