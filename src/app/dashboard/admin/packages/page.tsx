"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Star, Trash2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBdt } from "@/lib/utils";
import { ApiClientError, packagesApi } from "@/services/api";
import type { CateringPackage } from "@/types";

export default function AdminPackagesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<CateringPackage | null>(null);

  const query = useQuery({
    queryKey: ["admin", "packages", search],
    queryFn: () => packagesApi.adminList({ search, limit: 50 }),
  });

  const patchMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      packagesApi.update(id, body),
    onSuccess: () => {
      toast.success("Package visibility updated");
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

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-primary">
          Manage Platform Packages
        </h2>
        <p className="text-sm text-muted-foreground">
          Control homepage featured placement, publication visibility, and
          remove policy-violating listings.
        </p>
      </div>

      <Card className="p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search all packages..."
            className="pl-9"
          />
        </div>
      </Card>

      {packages.length === 0 ? (
        <EmptyState
          title="No Packages Found"
          description="No packages matched your search criteria."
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
                <TableHead className="text-right">Remove</TableHead>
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
                        {cat?.name || "Category"}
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
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() => setDeleteTarget(pkg)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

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
