import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import { Plus, Pencil, Trash2, Search, Upload, Loader2, X } from "lucide-react";
import type { CdlTheme } from "@shared/cdl-schema";

const themeFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().optional(),
  price: z.coerce.number().min(0, "Price must be 0 or greater"),
  imageUrl: z.string().optional(),
  isActive: z.boolean().default(true),
});

type ThemeFormData = z.infer<typeof themeFormSchema>;

export default function ThemesTab() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTheme, setEditingTheme] = useState<CdlTheme | null>(null);
  const [deleteConfirmTheme, setDeleteConfirmTheme] = useState<CdlTheme | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const form = useForm<ThemeFormData>({
    resolver: zodResolver(themeFormSchema),
    defaultValues: {
      name: "",
      description: "",
      price: 0,
      imageUrl: "",
      isActive: true,
    },
  });

  const { data: themes = [], isLoading } = useQuery<CdlTheme[]>({
    queryKey: ["/api/cdl/themes"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/cdl/themes");
      const data = await res.json();
      // Normalize isActive to boolean for all themes
      return data.map((theme: any) => ({
        ...theme,
        isActive: Boolean(theme.isActive),
      }));
    },
    staleTime: 0, // Always refetch when invalidated
    refetchOnMount: true,
  });

  const createMutation = useMutation({
    mutationFn: async (data: ThemeFormData) => {
      const res = await apiRequest("POST", "/api/cdl/themes", data);
      return res.json();
    },
    onSuccess: async () => {
      // Invalidate and immediately refetch
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/themes"] });
      await queryClient.refetchQueries({ queryKey: ["/api/cdl/themes"] });
      toast({ title: "Theme created successfully" });
      closeModal();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create theme",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<ThemeFormData> }) => {
      const res = await apiRequest("PATCH", `/api/cdl/themes/${id}`, data);
      return res.json();
    },
    onSuccess: async () => {
      // Invalidate and immediately refetch
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/themes"] });
      await queryClient.refetchQueries({ queryKey: ["/api/cdl/themes"] });
      toast({ title: "Theme updated successfully" });
      closeModal();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update theme",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/cdl/themes/${id}`);
      return res.json();
    },
    onSuccess: async () => {
      // Invalidate all theme-related queries
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/themes"] });
      // Force immediate refetch
      await queryClient.refetchQueries({ queryKey: ["/api/cdl/themes"], type: "active" });
      // Also invalidate public CDL queries
      await queryClient.invalidateQueries({ queryKey: ["/api/cdl/public"] });
      toast({ title: "Theme deactivated successfully" });
      setDeleteConfirmTheme(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to deactivate theme",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please upload an image file",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Maximum file size is 5MB",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await fetch("/api/cdl/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error("Upload failed");
      }

      const data = await res.json();
      form.setValue("imageUrl", data.url);
      toast({ title: "Image uploaded successfully" });
    } catch (error) {
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const openAddModal = () => {
    setEditingTheme(null);
    form.reset({
      name: "",
      description: "",
      price: 0,
      imageUrl: "",
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (theme: CdlTheme) => {
    setEditingTheme(theme);
    form.reset({
      name: theme.name,
      description: theme.description || "",
      price: theme.price,
      imageUrl: theme.imageUrl || "",
      isActive: theme.isActive,
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingTheme(null);
    form.reset();
  };

  const handleSubmit = (data: ThemeFormData) => {
    if (editingTheme) {
      updateMutation.mutate({ id: editingTheme.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const filteredThemes = themes.filter((theme) => {
    const matchesSearch =
      theme.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      theme.description?.toLowerCase().includes(searchQuery.toLowerCase());
    // Ensure isActive is properly compared as boolean
    const isActive = Boolean(theme.isActive);
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && isActive) ||
      (statusFilter === "inactive" && !isActive);
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Themes Management</h2>
          <p className="text-sm text-muted-foreground">
            Manage themes available for customer selection
          </p>
        </div>
        <Button onClick={openAddModal}>
          <Plus className="h-4 w-4 mr-2" />
          Add New Theme
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search themes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <Button
            variant={statusFilter === "all" ? "default" : "outline"}
            onClick={() => setStatusFilter("all")}
            size="sm"
          >
            All
          </Button>
          <Button
            variant={statusFilter === "active" ? "default" : "outline"}
            onClick={() => setStatusFilter("active")}
            size="sm"
          >
            Active
          </Button>
          <Button
            variant={statusFilter === "inactive" ? "default" : "outline"}
            onClick={() => setStatusFilter("inactive")}
            size="sm"
          >
            Inactive
          </Button>
        </div>
      </div>

      {/* Themes Table */}
      {isLoading ? (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">Image</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-32">Price</TableHead>
                <TableHead className="w-24">Status</TableHead>
                <TableHead className="w-32">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredThemes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-12">
                    No themes found
                  </TableCell>
                </TableRow>
              ) : (
                filteredThemes.map((theme) => (
                  <TableRow key={theme.id}>
                    <TableCell>
                      {theme.imageUrl ? (
                        <img
                          src={theme.imageUrl}
                          alt={theme.name}
                          className="w-12 h-12 object-cover rounded"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-muted rounded flex items-center justify-center text-xs text-muted-foreground">
                          No image
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{theme.name}</TableCell>
                    <TableCell>
                      {theme.description ? (
                        <span className="text-sm text-muted-foreground line-clamp-2">
                          {theme.description}
                        </span>
                      ) : (
                        <span className="text-sm text-muted-foreground italic">
                          No description
                        </span>
                      )}
                    </TableCell>
                    <TableCell>₹{theme.price.toFixed(2)}</TableCell>
                    <TableCell>
                      {theme.isActive ? (
                        <Badge variant="default">Active</Badge>
                      ) : (
                        <Badge variant="secondary">Inactive</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditModal(theme)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteConfirmTheme(theme)}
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
        </div>
      )}

      {/* Add/Edit Modal */}
      <Dialog open={isModalOpen} onOpenChange={closeModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingTheme ? "Edit Theme" : "Add New Theme"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">
                Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                {...form.register("name")}
                placeholder="Enter theme name"
              />
              {form.formState.errors.name && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                {...form.register("description")}
                placeholder="Enter theme description"
                rows={3}
              />
            </div>

            {/* Price */}
            <div className="space-y-2">
              <Label htmlFor="price">
                Price (₹) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                {...form.register("price")}
                placeholder="0.00"
              />
              {form.formState.errors.price && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.price.message}
                </p>
              )}
            </div>

            {/* Image Upload */}
            <div className="space-y-2">
              <Label>Theme Image</Label>
              <div className="flex gap-2">
                <Input
                  {...form.register("imageUrl")}
                  placeholder="Image URL or upload below"
                  className="flex-1"
                />
                <Label
                  htmlFor="file-upload"
                  className="cursor-pointer"
                >
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isUploading}
                    asChild
                  >
                    <span>
                      {isUploading ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Upload className="h-4 w-4 mr-2" />
                      )}
                      Upload
                    </span>
                  </Button>
                </Label>
                <input
                  id="file-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
              {form.watch("imageUrl") && (
                <div className="relative mt-2">
                  <img
                    src={form.watch("imageUrl")}
                    alt="Preview"
                    className="w-full max-h-48 object-contain rounded border"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2"
                    onClick={() => form.setValue("imageUrl", "")}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>

            {/* Active Toggle */}
            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={form.watch("isActive")}
                onCheckedChange={(checked) => form.setValue("isActive", checked)}
              />
              <Label htmlFor="isActive">Active (visible to customers)</Label>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeModal}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  createMutation.isPending || updateMutation.isPending || isUploading
                }
              >
                {(createMutation.isPending || updateMutation.isPending) && (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                )}
                {editingTheme ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteConfirmTheme}
        onOpenChange={() => setDeleteConfirmTheme(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate Theme</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to deactivate "{deleteConfirmTheme?.name}"? This will
              hide it from customers, but you can reactivate it later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteConfirmTheme && deleteMutation.mutate(deleteConfirmTheme.id)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              )}
              Deactivate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
