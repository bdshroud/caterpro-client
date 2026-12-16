"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Edit3,
  Eye,
  Loader2,
  Plus,
  Trash2,
  Users,
  Utensils,
} from "lucide-react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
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
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { formatBdt, getSafeImageSrc } from "@/lib/utils";
import { packageFormSchema } from "@/schemas";
import { ApiClientError, categoriesApi, packagesApi } from "@/services/api";
import type { CateringPackage } from "@/types";

type PackageFormValues = z.infer<typeof packageFormSchema>;

const DEFAULT_FORM_VALUES: PackageFormValues = {
  packageName: "",
  description: "",
  category: "",
  packageImages: ["/images/catering/royal-wedding.jpg"],
  pricePerPerson: 500,
  minimumGuests: 50,
  includedMenuItems: [
    {
      name: "",
      image: "/images/catering/royal-wedding.jpg",
      description: "",
      foodCategory: "Main Course",
      additionalInfo: "",
    },
  ],
  additionalInfo: "",
  publishedStatus: true,
};

export default function ManagerPackagesPage() {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<CateringPackage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CateringPackage | null>(null);
  const [inspectPkg, setInspectPkg] = useState<CateringPackage | null>(null);

  const packagesQuery = useQuery({
    queryKey: ["packages", "manager"],
    queryFn: () => packagesApi.getManagerPackages(),
  });

  const categoriesQuery = useQuery({
    queryKey: ["categories", "public"],
    queryFn: () => categoriesApi.list(false),
  });

  const {
    register,
    control,
    reset,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<PackageFormValues>({
    resolver: zodResolver(packageFormSchema) as never,
    defaultValues: DEFAULT_FORM_VALUES,
  });

  const {
    fields: menuFields,
    append: appendMenu,
    remove: removeMenu,
  } = useFieldArray({
    control,
    name: "includedMenuItems",
  });

  const watchedImages = watch("packageImages");

  const saveMutation = useMutation({
    mutationFn: (values: PackageFormValues) =>
      editingPkg
        ? packagesApi.update(editingPkg._id, values)
        : packagesApi.create(values),
    onSuccess: () => {
      toast.success(
        editingPkg
          ? "Catering package updated"
          : "Catering package created and published"
      );
      setFormOpen(false);
      setEditingPkg(null);
      reset(DEFAULT_FORM_VALUES);
      void queryClient.invalidateQueries({ queryKey: ["packages", "manager"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics", "manager"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError ? err.message : "Failed to save package"
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => packagesApi.remove(id),
    onSuccess: (res) => {
      toast.success(
        res.data.archived
          ? "Package archived to preserve existing booking history"
          : "Package deleted permanently"
      );
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["packages", "manager"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError ? err.message : "Failed to remove package"
      );
      setDeleteTarget(null);
    },
  });

  function openCreateDialog() {
    setEditingPkg(null);
    reset({
      ...DEFAULT_FORM_VALUES,
      category: categoriesQuery.data?.data[0]?._id || "",
    });
    setFormOpen(true);
  }

  function openEditDialog(pkg: CateringPackage) {
    setEditingPkg(pkg);
    reset({
      packageName: pkg.packageName,
      description: pkg.description,
      category:
        typeof pkg.category === "object" ? pkg.category._id : pkg.category,
      packageImages:
        pkg.packageImages.length > 0
          ? pkg.packageImages
          : ["/images/catering/royal-wedding.jpg"],
      pricePerPerson: pkg.pricePerPerson,
      minimumGuests: pkg.minimumGuests,
      includedMenuItems: pkg.includedMenuItems.map((m) => ({
        name: m.name,
        image: m.image,
        description: m.description,
        foodCategory: m.foodCategory,
        additionalInfo: m.additionalInfo || "",
      })),
      additionalInfo: pkg.additionalInfo || "",
      publishedStatus: pkg.publishedStatus,
    });
    setFormOpen(true);
  }

  if (packagesQuery.isLoading) return <DashboardSkeleton />;

  if (packagesQuery.isError) {
    return (
      <ErrorState
        message={packagesQuery.error.message}
        onRetry={() => void packagesQuery.refetch()}
      />
    );
  }

  const packages = packagesQuery.data?.data ?? [];
  const categories = categoriesQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-3xl font-bold text-primary">
            Manage Catering Packages
          </h2>
          <p className="text-sm text-muted-foreground">
            Create packages with embedded multi-course menus, pricing per
            person, and minimum guest rules.
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="h-4 w-4" />
          New Catering Package
        </Button>
      </div>

      {packages.length === 0 ? (
        <EmptyState
          title="No Catering Packages Yet"
          description="Create your first signature catering package with dishes and pricing to start receiving bookings."
          action={
            <Button onClick={openCreateDialog}>
              <Plus className="h-4 w-4" />
              Create First Package
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {packages.map((pkg) => {
            const catName =
              typeof pkg.category === "object" ? pkg.category.name : "Category";
            return (
              <Card key={pkg._id} className="flex h-full flex-col overflow-hidden">
                <div className="relative h-44 bg-muted">
                  <img
                    src={getSafeImageSrc(pkg.packageImages?.[0])}
                    alt={pkg.packageName}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute left-3 top-3 flex gap-2">
                    <Badge variant="secondary" className="bg-background/95">
                      {catName}
                    </Badge>
                    <Badge variant={pkg.publishedStatus ? "success" : "warning"}>
                      {pkg.publishedStatus ? "Published" : "Draft"}
                    </Badge>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-2xl font-semibold text-foreground">
                    {pkg.packageName}
                  </h3>
                  <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2">
                    {pkg.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="font-mono font-semibold text-primary">
                      {formatBdt(pkg.pricePerPerson)} / guest
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      Min {pkg.minimumGuests}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Utensils className="h-3.5 w-3.5" />
                      {pkg.includedMenuItems.length} courses
                    </span>
                  </div>

                  <div className="mt-auto flex items-center gap-2 border-t border-border pt-4 mt-5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setInspectPkg(pkg)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Menu
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditDialog(pkg)}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="ml-auto text-destructive hover:text-destructive"
                      onClick={() => setDeleteTarget(pkg)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Package Create / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {editingPkg ? "Edit Catering Package" : "Create Catering Package"}
            </DialogTitle>
            <DialogDescription>
              Menu items are embedded directly inside the package and snapshotted
              on customer bookings.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSubmit((vals) => saveMutation.mutate(vals))}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="pkg-name">Package Name</Label>
                <Input
                  id="pkg-name"
                  placeholder="Shahi Walima Banquet"
                  {...register("packageName")}
                />
                {errors.packageName ? (
                  <p className="text-xs text-destructive">
                    {errors.packageName.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label>Category</Label>
                <Controller
                  control={control}
                  name="category"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat._id} value={cat._id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.category ? (
                  <p className="text-xs text-destructive">
                    {errors.category.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="pkg-price">Price Per Person (BDT)</Label>
                <Input
                  id="pkg-price"
                  type="number"
                  min={1}
                  {...register("pricePerPerson")}
                />
                {errors.pricePerPerson ? (
                  <p className="text-xs text-destructive">
                    {errors.pricePerPerson.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pkg-min">Minimum Guests</Label>
                <Input
                  id="pkg-min"
                  type="number"
                  min={1}
                  {...register("minimumGuests")}
                />
                {errors.minimumGuests ? (
                  <p className="text-xs text-destructive">
                    {errors.minimumGuests.message}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border px-4 py-2.5 mt-auto">
                <Label htmlFor="pub-switch" className="cursor-pointer">
                  Published Publicly
                </Label>
                <Controller
                  control={control}
                  name="publishedStatus"
                  render={({ field }) => (
                    <Switch
                      id="pub-switch"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  )}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pkg-desc">Package Description</Label>
              <Textarea
                id="pkg-desc"
                placeholder="Describe culinary style, buffet presentation, and serving standards..."
                {...register("description")}
              />
              {errors.description ? (
                <p className="text-xs text-destructive">
                  {errors.description.message}
                </p>
              ) : null}
            </div>

            {/* Package Images */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Package Photography ({watchedImages.length})</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setValue("packageImages", [
                      ...watchedImages,
                      "/images/catering/corporate-buffet.jpg",
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Photo
                </Button>
              </div>
              {watchedImages.map((imgUrl, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <div className="flex-1">
                    <ImageUploadField
                      value={imgUrl}
                      onChange={(val) => {
                        const next = [...watchedImages];
                        next[idx] = val;
                        setValue("packageImages", next);
                      }}
                      folder="packages"
                    />
                  </div>
                  {watchedImages.length > 1 ? (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="text-destructive mt-1"
                      onClick={() =>
                        setValue(
                          "packageImages",
                          watchedImages.filter((_, i) => i !== idx)
                        )
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  ) : null}
                </div>
              ))}
              {errors.packageImages ? (
                <p className="text-xs text-destructive">
                  {errors.packageImages.message}
                </p>
              ) : null}
            </div>

            {/* Dynamic Embedded Menu Items */}
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-base font-semibold">
                    Included Menu Items ({menuFields.length})
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Add every course included in this package.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    appendMenu({
                      name: "",
                      image: "/images/catering/royal-wedding.jpg",
                      description: "",
                      foodCategory: "Main Course",
                      additionalInfo: "",
                    })
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Dish
                </Button>
              </div>

              <div className="space-y-4">
                {menuFields.map((field, idx) => (
                  <Card key={field.id} className="p-4 bg-secondary/35 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                        Dish #{idx + 1}
                      </span>
                      {menuFields.length > 1 ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="text-destructive h-7 px-2"
                          onClick={() => removeMenu(idx)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </Button>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label>Dish Name</Label>
                        <Input
                          placeholder="e.g. Basmati Mutton Kacchi"
                          {...register(`includedMenuItems.${idx}.name`)}
                        />
                        {errors.includedMenuItems?.[idx]?.name ? (
                          <p className="text-xs text-destructive">
                            {errors.includedMenuItems[idx]?.name?.message}
                          </p>
                        ) : null}
                      </div>

                      <div className="space-y-1">
                        <Label>Food Category</Label>
                        <Input
                          placeholder="Starter / Main Course / Dessert"
                          {...register(`includedMenuItems.${idx}.foodCategory`)}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label>Dish Description</Label>
                      <Input
                        placeholder="Slow-cooked saffron basmati with tender marinated mutton..."
                        {...register(`includedMenuItems.${idx}.description`)}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label>Dish Image</Label>
                      <Controller
                        control={control}
                        name={`includedMenuItems.${idx}.image`}
                        render={({ field: imgField }) => (
                          <ImageUploadField
                            value={imgField.value}
                            onChange={imgField.onChange}
                            folder="menu-items"
                          />
                        )}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label>Additional Info (Optional)</Label>
                      <Input
                        placeholder="e.g. Served with mint chutney"
                        {...register(
                          `includedMenuItems.${idx}.additionalInfo`
                        )}
                      />
                    </div>
                  </Card>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pkg-add">Additional Package Notes</Label>
              <Input
                id="pkg-add"
                placeholder="Buffet service staff, chafing setup, dietary options..."
                {...register("additionalInfo")}
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editingPkg ? (
                  "Update Package"
                ) : (
                  "Create Package"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Menu Inspection Dialog */}
      <Dialog
        open={Boolean(inspectPkg)}
        onOpenChange={(open) => !open && setInspectPkg(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{inspectPkg?.packageName}</DialogTitle>
            <DialogDescription>
              {formatBdt(inspectPkg?.pricePerPerson || 0)}/person • Min{" "}
              {inspectPkg?.minimumGuests} guests
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {inspectPkg?.includedMenuItems.map((m, i) => (
              <Card key={i} className="p-3 flex gap-3 items-center">
                <img
                  src={getSafeImageSrc(m.image)}
                  alt={m.name}
                  className="h-14 w-16 rounded-lg object-cover shrink-0"
                />
                <div className="min-w-0">
                  <Badge variant="secondary" className="text-[10px]">
                    {m.foodCategory}
                  </Badge>
                  <p className="mt-1 font-semibold text-sm truncate">{m.name}</p>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {m.description}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete / Archive Confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Catering Package?</AlertDialogTitle>
            <AlertDialogDescription>
              If &ldquo;{deleteTarget?.packageName}&rdquo; has existing customer
              bookings, CaterPro automatically soft-archives it so historical
              booking records remain intact.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Package</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                deleteTarget && deleteMutation.mutate(deleteTarget._id)
              }
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? "Removing..." : "Confirm Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
