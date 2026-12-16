"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Eye, Search, ShieldOff, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import {
  DashboardSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/shared/StateFeedback";
import {
  ApprovalStatusBadge,
  BookingStatusBadge,
} from "@/components/shared/StatusBadge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBdt, formatDate } from "@/lib/utils";
import { ApiClientError, managersApi } from "@/services/api";
import type { ManagerProfile } from "@/types";

export default function AdminManagersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [approvalFilter, setApprovalFilter] = useState("all");
  const [inspectId, setInspectId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ManagerProfile | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const listQuery = useQuery({
    queryKey: ["admin", "managers", search, approvalFilter],
    queryFn: () =>
      managersApi.adminList({
        search,
        approvalStatus: approvalFilter,
        limit: 50,
      }),
  });

  const detailQuery = useQuery({
    queryKey: ["admin", "manager-detail", inspectId],
    queryFn: () => managersApi.adminGetById(inspectId!),
    enabled: Boolean(inspectId),
  });

  const approvalMutation = useMutation({
    mutationFn: ({
      id,
      approvalStatus,
      rejectionReason,
    }: {
      id: string;
      approvalStatus: "Approved" | "Rejected";
      rejectionReason?: string;
    }) =>
      managersApi.adminSetApproval(id, { approvalStatus, rejectionReason }),
    onSuccess: (_res, vars) => {
      toast.success(`Manager ${vars.approvalStatus.toLowerCase()} successfully`);
      setRejectTarget(null);
      setRejectReason("");
      void queryClient.invalidateQueries({ queryKey: ["admin", "managers"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics", "admin"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Failed to update manager approval"
      );
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, activeStatus }: { id: string; activeStatus: boolean }) =>
      managersApi.adminSetStatus(id, activeStatus),
    onSuccess: (_res, vars) => {
      toast.success(
        vars.activeStatus ? "Manager activated" : "Manager deactivated"
      );
      void queryClient.invalidateQueries({ queryKey: ["admin", "managers"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError ? err.message : "Status update failed"
      );
    },
  });

  if (listQuery.isLoading) return <DashboardSkeleton />;

  if (listQuery.isError) {
    return (
      <ErrorState
        message={listQuery.error.message}
        onRetry={() => void listQuery.refetch()}
      />
    );
  }

  const managers = listQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-primary">
          Manage Catering Managers
        </h2>
        <p className="text-sm text-muted-foreground">
          Authorize pending catering partners, inspect associated packages and
          bookings, or toggle active status.
        </p>
      </div>

      <Card className="p-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by business name or location..."
            className="pl-9"
          />
        </div>
        <Select value={approvalFilter} onValueChange={setApprovalFilter}>
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Applications</SelectItem>
            <SelectItem value="Pending">Pending Review</SelectItem>
            <SelectItem value="Approved">Approved</SelectItem>
            <SelectItem value="Rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </Card>

      {managers.length === 0 ? (
        <EmptyState
          title="No Managers Found"
          description="No manager applications match your current filter."
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Business &amp; Owner</TableHead>
                <TableHead>Contact &amp; Address</TableHead>
                <TableHead>Catalog / Bookings</TableHead>
                <TableHead>Approval</TableHead>
                <TableHead>Active</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {managers.map((m) => {
                const owner = typeof m.user === "object" ? m.user : null;
                return (
                  <TableRow key={m._id}>
                    <TableCell>
                      <p className="font-semibold">{m.businessName}</p>
                      <p className="text-xs text-muted-foreground">
                        {owner?.name} • {owner?.email}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm">{m.contactNumber}</p>
                      <p className="text-xs text-muted-foreground max-w-[200px] truncate">
                        {m.address}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs">
                      <span>{m.packageCount ?? 0} packages</span> •{" "}
                      <span>{m.bookingCount ?? 0} bookings</span>
                    </TableCell>
                    <TableCell>
                      <ApprovalStatusBadge status={m.approvalStatus} />
                    </TableCell>
                    <TableCell>
                      <Badge variant={m.activeStatus ? "success" : "secondary"}>
                        {m.activeStatus ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setInspectId(m._id)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Inspect
                        </Button>
                        {m.approvalStatus === "Pending" ? (
                          <>
                            <Button
                              size="sm"
                              disabled={approvalMutation.isPending}
                              onClick={() =>
                                approvalMutation.mutate({
                                  id: m._id,
                                  approvalStatus: "Approved",
                                })
                              }
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setRejectTarget(m)}
                            >
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        ) : m.approvalStatus === "Approved" ? (
                          <Button
                            size="sm"
                            variant={m.activeStatus ? "outline" : "default"}
                            onClick={() =>
                              statusMutation.mutate({
                                id: m._id,
                                activeStatus: !m.activeStatus,
                              })
                            }
                          >
                            {m.activeStatus ? (
                              <>
                                <ShieldOff className="h-3.5 w-3.5" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Activate
                              </>
                            )}
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Inspect Manager Details Modal */}
      <Dialog
        open={Boolean(inspectId)}
        onOpenChange={(open) => !open && setInspectId(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {detailQuery.data?.data.profile.businessName || "Manager Details"}
            </DialogTitle>
            <DialogDescription>
              {detailQuery.data?.data.profile.address} •{" "}
              {detailQuery.data?.data.profile.contactNumber}
            </DialogDescription>
          </DialogHeader>
          {detailQuery.isLoading ? (
            <DashboardSkeleton />
          ) : detailQuery.data ? (
            <div className="space-y-5 text-sm">
              <p className="text-muted-foreground">
                {detailQuery.data.data.profile.businessDescription}
              </p>

              <div>
                <h4 className="font-semibold mb-2">
                  Associated Packages ({detailQuery.data.data.packages.length})
                </h4>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {detailQuery.data.data.packages.map((p) => (
                    <div
                      key={p._id}
                      className="flex justify-between rounded-lg border border-border px-3 py-2"
                    >
                      <span className="font-medium">{p.packageName}</span>
                      <span className="font-mono text-primary">
                        {formatBdt(p.pricePerPerson)}/guest
                      </span>
                    </div>
                  ))}
                  {detailQuery.data.data.packages.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No packages created yet.
                    </p>
                  ) : null}
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">
                  Associated Bookings ({detailQuery.data.data.bookings.length})
                </h4>
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {detailQuery.data.data.bookings.map((b) => (
                    <div
                      key={b._id}
                      className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
                    >
                      <div>
                        <p className="font-medium">
                          {b.packageSnapshot.packageName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(b.eventDate)} • {b.guestCount} guests
                        </p>
                      </div>
                      <BookingStatusBadge status={b.bookingStatus} />
                    </div>
                  ))}
                  {detailQuery.data.data.bookings.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No bookings yet.
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Reject Reason Modal */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && setRejectTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Manager Application</DialogTitle>
            <DialogDescription>
              Provide feedback to {rejectTarget?.businessName}.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Reason for rejection..."
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                rejectTarget &&
                approvalMutation.mutate({
                  id: rejectTarget._id,
                  approvalStatus: "Rejected",
                  rejectionReason: rejectReason,
                })
              }
            >
              Confirm Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
