"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Eye, Loader2, Search, Star, Trash2, Utensils } from "lucide-react";
import { toast } from "sonner";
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
  DialogFooter,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBdt, getSafeImageSrc } from "@/lib/utils";
import { ApiClientError, categoriesApi, packagesApi } from "@/services/api";
import type { CateringPackage } from "@/types";

export default function AdminPackagesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [publishedFilter, setPublishedFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState<CateringPackage | null>(null);
  const [inspectPkg, setInspectPkg] = useState<CateringPackage | null>(null);
  const [editPkg, setEditPkg] = useState<CateringPackage | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editPrice, setEditPrice] = useState(0);
  const [editMinGuests, setEditMinGuests] = useState(1);
  const [editInfo, setEditInfo] = useState("");

  const categoriesQuery = useQuery({
    queryKey: ["admin", "categories-filter"],
    queryFn: () => categoriesApi.list(true),
  });

  const query = useQuery({
    queryKey: [
      "admin",
      "packages",
      { search, categoryFilter, publishedFilter },
    ],
    queryFn: () =>
      packagesApi.adminList({
        search,
        category: categoryFilter !== "all" ? categoryFilter : undefined,
        publishedStatus: publishedFilter,
        limit: 50,
      }),
  });

  const patchMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      packagesApi.update(id, body),
    onSuccess: () => {
      toast.success("Package updated");
      setEditPkg(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "packages"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError ? err.message : "Update failed"
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => packagesApi.remove(id),
    onSuccess: (res) => {
      toast.success(
        res.data.archived
          ? "Package archived to preserve booking history"
          : "Package removed"
      );
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "packages"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError ? err.message : "Removal failed"
      );
      setDeleteTarget(null);
    },
  });

  function openEditModal(pkg: CateringPackage) {
    setEditPkg(pkg);
    setEditName(pkg.packageName);
    setEditDesc(pkg.description);
    setEditPrice(pkg.pricePerPerson);
    setEditMinGuests(pkg.minimumGuests);
    setEditInfo(pkg.additionalInfo || "");
  }

  if (query.isLoading) return <DashboardSkeleton />;

  if (query.isError) {
    return (
      <ErrorState
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const packages = query.data?.data ?? [];
  const categories = categoriesQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-primary">
          Manage Platform Packages
        </h2>
        <p className="text-sm text-muted-foreground">
          Search, filter, inspect full menu items, edit package details, manage
          visibility, and remove policy-violating listings.
        </p>
      </div>

      <Card className="p-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2 relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search packages by name or description..."
            className="pl-9"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger>
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c._id} value={c._id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={publishedFilter} onValueChange={setPublishedFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Visibility" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Visibility</SelectItem>
            <SelectItem value="true">Published Only</SelectItem>
            <SelectItem value="false">Unpublished Only</SelectItem>
          </SelectContent>
        </Select>
      </Card>

      {packages.length === 0 ? (
        <EmptyState
          title="No Packages Found"
          description="No packages matched your search and filter criteria."
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Package</TableHead>
                <TableHead>Caterer</TableHead>
                <TableHead>Price / Min</TableHead>
                <TableHead>Featured</TableHead>
                <TableHead>Published</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {packages.map((pkg) => {
                const cat =
                  typeof pkg.category === "object" ? pkg.category : null;
                const mgr =
                  typeof pkg.managerProfile === "object"
                    ? pkg.managerProfile
                    : null;
                return (
                  <TableRow key={pkg._id}>
                    <TableCell>
                      <p className="font-semibold text-sm">{pkg.packageName}</p>
                      <Badge variant="secondary" className="mt-1 text-[10px]">
                        {cat?.name || "Category"} •{" "}
                        {pkg.includedMenuItems.length} courses
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {mgr?.businessName || "Partner"}
                    </TableCell>
                    <TableCell>
                      <p className="font-mono font-semibold text-primary">
                        {formatBdt(pkg.pricePerPerson)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Min {pkg.minimumGuests}
                      </p>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={pkg.featuredStatus}
                          onCheckedChange={(checked) =>
                            patchMutation.mutate({
                              id: pkg._id,
                              body: { featuredStatus: checked },
                            })
                          }
                        />
                        {pkg.featuredStatus ? (
                          <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={pkg.publishedStatus}
                        onCheckedChange={(checked) =>
                          patchMutation.mutate({
                            id: pkg._id,
                            body: { publishedStatus: checked },
                          })
                        }
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setInspectPkg(pkg)}
                          title="View full package & menu"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEditModal(pkg)}
                          title="Edit package information"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive"
                          onClick={() => setDeleteTarget(pkg)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Inspect Package & Embedded Menu Modal */}
      <Dialog
        open={Boolean(inspectPkg)}
        onOpenChange={(open) => !open && setInspectPkg(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{inspectPkg?.packageName}</DialogTitle>
            <DialogDescription>
              {formatBdt(inspectPkg?.pricePerPerson || 0)}/guest • Min{" "}
              {inspectPkg?.minimumGuests} guests
            </DialogDescription>
          </DialogHeader>
          {inspectPkg ? (
            <div className="space-y-4 text-sm">
              <p className="text-muted-foreground">{inspectPkg.description}</p>
              {inspectPkg.additionalInfo ? (
                <p className="rounded-xl bg-secondary/50 p-3 text-xs">
                  <strong>Notes:</strong> {inspectPkg.additionalInfo}
                </p>
              ) : null}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 max-h-64 overflow-y-auto">
                {inspectPkg.includedMenuItems.map((item, idx) => (
                  <Card key={idx} className="p-3 flex items-center gap-3">
                    {item.image ? (
                      <img
                        src={getSafeImageSrc(item.image)}
                        alt={item.name}
                        className="h-12 w-14 rounded-lg object-cover shrink-0"
                      />
                    ) : (
                      <div className="flex h-12 w-14 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary/60">
                        <Utensils className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <Badge variant="secondary" className="text-[10px]">
                        {item.foodCategory}
                      </Badge>
                      <p className="mt-1 font-semibold text-xs truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground line-clamp-2">
                        {item.description}
                      </p>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Admin Edit Package Modal */}
      <Dialog
        open={Boolean(editPkg)}
        onOpenChange={(open) => !open && setEditPkg(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Package Information</DialogTitle>
            <DialogDescription>
              Update package details or pricing if moderation is required.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ep-name">Package Name</Label>
              <Input
                id="ep-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ep-price">Price Per Person (BDT)</Label>
                <Input
                  id="ep-price"
                  type="number"
                  min={1}
                  value={editPrice}
                  onChange={(e) => setEditPrice(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ep-min">Minimum Guests</Label>
                <Input
                  id="ep-min"
                  type="number"
                  min={1}
                  value={editMinGuests}
                  onChange={(e) => setEditMinGuests(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ep-desc">Description</Label>
              <Textarea
                id="ep-desc"
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ep-info">Additional Information</Label>
              <Input
                id="ep-info"
                value={editInfo}
                onChange={(e) => setEditInfo(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditPkg(null)}>
              Cancel
            </Button>
            <Button
              disabled={patchMutation.isPending}
              onClick={() =>
                editPkg &&
                patchMutation.mutate({
                  id: editPkg._id,
                  body: {
                    packageName: editName,
                    description: editDesc,
                    pricePerPerson: editPrice,
                    minimumGuests: editMinGuests,
                    additionalInfo: editInfo,
                  },
                })
              }
            >
              {patchMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Package?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleteTarget?.packageName}&rdquo; will be deleted or
              archived if bookings already reference it.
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
              Confirm Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
