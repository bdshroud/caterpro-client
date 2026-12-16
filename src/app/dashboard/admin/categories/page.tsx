"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Loader2, Plus, Trash2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { ImageUploadField } from "@/components/shared/ImageUploadField";
import {
  DashboardSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/shared/StateFeedback";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { getSafeImageSrc } from "@/lib/utils";
import { categorySchema } from "@/schemas";
import { ApiClientError, categoriesApi } from "@/services/api";
import type { Category } from "@/types";

type CategoryValues = z.infer<typeof categorySchema>;

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const query = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: () => categoriesApi.list(true),
  });

  const {
    register,
    control,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: "",
      description: "",
      image: "/images/catering/royal-wedding.jpg",
      activeStatus: true,
    },
  });

  const saveMutation = useMutation({
    mutationFn: (values: CategoryValues) =>
      editing
        ? categoriesApi.update(editing._id, values)
        : categoriesApi.create(values),
    onSuccess: () => {
      toast.success(editing ? "Category updated" : "Category created");
      setDialogOpen(false);
      setEditing(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      void queryClient.invalidateQueries({ queryKey: ["categories", "public"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError ? err.message : "Failed to save category"
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => categoriesApi.remove(id),
    onSuccess: () => {
      toast.success("Category deleted");
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError ? err.message : "Cannot delete category"
      );
      setDeleteTarget(null);
    },
  });

  if (query.isLoading) return <DashboardSkeleton />;

  if (query.isError) {
    return (
      <ErrorState
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const categories = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-3xl font-bold text-primary">
            Manage Categories
          </h2>
          <p className="text-sm text-muted-foreground">
            Create and maintain culinary categories for package discovery.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            reset({
              name: "",
              description: "",
              image: "/images/catering/royal-wedding.jpg",
              activeStatus: true,
            });
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Category
        </Button>
      </div>

      {categories.length === 0 ? (
        <EmptyState
          title="No Categories Yet"
          description="Add your first catering category."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Card key={cat._id} className="overflow-hidden flex flex-col">
              <div className="relative h-36 bg-muted">
                <img
                  src={getSafeImageSrc(cat.image)}
                  alt={cat.name}
                  className="h-full w-full object-cover"
                />
                <Badge
                  variant={cat.activeStatus ? "success" : "secondary"}
                  className="absolute left-3 top-3"
                >
                  {cat.activeStatus ? "Active" : "Inactive"}
                </Badge>
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="font-display text-2xl font-semibold text-primary">
                  {cat.name}
                </h3>
                <p className="mt-1.5 text-xs text-muted-foreground flex-1">
                  {cat.description}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <span className="text-xs text-muted-foreground">
                    {cat.packageCount ?? 0} packages
                  </span>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditing(cat);
                        reset({
                          name: cat.name,
                          description: cat.description,
                          image: cat.image,
                          activeStatus: cat.activeStatus,
                        });
                        setDialogOpen(true);
                      }}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      onClick={() => setDeleteTarget(cat)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Category" : "Create Category"}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={handleSubmit((vals) => saveMutation.mutate(vals))}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Category Name</Label>
              <Input id="cat-name" {...register("name")} />
              {errors.name ? (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">Description</Label>
              <Textarea id="cat-desc" {...register("description")} />
              {errors.description ? (
                <p className="text-xs text-destructive">
                  {errors.description.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label>Image</Label>
              <Controller
                control={control}
                name="image"
                render={({ field }) => (
                  <ImageUploadField
                    value={field.value}
                    onChange={field.onChange}
                    folder="categories"
                  />
                )}
              />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border px-4 py-2.5">
              <Label htmlFor="cat-active">Active Status</Label>
              <Controller
                control={control}
                name="activeStatus"
                render={({ field }) => (
                  <Switch
                    id="cat-active"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                {editing ? "Save Changes" : "Create Category"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Category?</AlertDialogTitle>
            <AlertDialogDescription>
              Categories linked to active packages cannot be deleted until
              packages are reassigned or archived.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                deleteTarget && deleteMutation.mutate(deleteTarget._id)
              }
              className="bg-destructive text-destructive-foreground"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
