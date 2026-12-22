"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  Eye,
  Loader2,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  DashboardSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/shared/StateFeedback";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { ApiClientError, bookingsApi, managersApi } from "@/services/api";
import type { Booking, BookingStatus } from "@/types";

interface AdminBookingsPageProps {
  initialStatus?: BookingStatus | "all";
}

export default function AdminBookingsPage({
  initialStatus = "all",
}: AdminBookingsPageProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [managerId, setManagerId] = useState("all");
  const [bookingStatus, setBookingStatus] =
    useState<BookingStatus | "all">(initialStatus);
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [inspectBooking, setInspectBooking] = useState<Booking | null>(null);
  const [modFlagged, setModFlagged] = useState(false);
  const [modNotes, setModNotes] = useState("");
  const [assignManagerId, setAssignManagerId] = useState("");
  const [rejectTarget, setRejectTarget] = useState<Booking | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const moderateMutation = useMutation({
    mutationFn: ({
      id,
      isFlagged,
      adminNotes,
      action,
    }: {
      id: string;
      isFlagged?: boolean;
      adminNotes?: string;
      action?: "flag_only" | "cancel_booking";
    }) => bookingsApi.adminModerate(id, { isFlagged, adminNotes, action }),
    onSuccess: (_res, vars) => {
      toast.success(
        vars.action === "cancel_booking"
          ? "Booking cancelled by compliance"
          : "Moderation notes updated"
      );
      setInspectBooking(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "bookings"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError ? err.message : "Moderation update failed"
      );
    },
  });

  const decisionMutation = useMutation({
    mutationFn: ({
      id,
      decision,
      reason,
    }: {
      id: string;
      decision: "Approved" | "Rejected";
      reason?: string;
    }) =>
      bookingsApi.adminDecision(id, {
        decision,
        ...(reason ? { rejectionReason: reason } : {}),
      }),
    onSuccess: (_res, vars) => {
      toast.success(
        vars.decision === "Approved"
          ? "Booking request approved"
          : "Booking request rejected"
      );
      setRejectTarget(null);
      setRejectionReason("");
      setInspectBooking(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "bookings"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not update booking decision"
      );
    },
  });

  const assignMutation = useMutation({
    mutationFn: ({ id, managerId }: { id: string; managerId: string }) =>
      bookingsApi.assignManager(id, managerId),
    onSuccess: () => {
      toast.success("Responsible manager updated");
      setInspectBooking(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "bookings"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not assign manager"
      );
    },
  });

  const managersQuery = useQuery({
    queryKey: ["admin", "managers-filter"],
    queryFn: () => managersApi.adminList({ limit: 100 }),
  });

  const bookingsQuery = useQuery({
    queryKey: [
      "admin",
      "bookings",
      { search, managerId, bookingStatus, paymentStatus, dateFrom, dateTo },
    ],
    queryFn: () =>
      bookingsApi.adminList({
        search,
        managerId,
        bookingStatus,
        paymentStatus,
        dateFrom,
        dateTo,
        limit: 50,
      }),
  });

  const bookings = bookingsQuery.data?.data ?? [];
  const managers = managersQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-primary">
          Manage Platform Bookings
        </h2>
        <p className="text-sm text-muted-foreground">
          Monitor every booking across customers and catering managers, inspect
          snapshots, and audit suspicious activity.
        </p>
      </div>

      <Card className="p-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2 space-y-1">
          <Label>Search Customer / Venue</Label>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Customer name, email, package..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label>Manager</Label>
          <Select value={managerId} onValueChange={setManagerId}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Managers</SelectItem>
              {managers.map((m) => {
                const uid =
                  typeof m.user === "object" ? m.user.id || m.user._id || "" : m.user;
                return (
                  <SelectItem key={m._id} value={uid}>
                    {m.businessName}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label>Booking Status</Label>
          <Select
            value={bookingStatus}
            onValueChange={(value) =>
              setBookingStatus(value as BookingStatus | "all")
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {[
                "Pending",
                "Approved",
                "Confirmed",
                "Preparation",
                "In Progress",
                "Completed",
                "Rejected",
                "Cancelled",
              ].map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label>Payment Status</Label>
          <Select value={paymentStatus} onValueChange={setPaymentStatus}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Payments</SelectItem>
              {["Pending", "Paid", "Failed", "Refunded"].map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label>From</Label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label>To</Label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {bookingsQuery.isLoading ? (
        <DashboardSkeleton />
      ) : bookingsQuery.isError ? (
        <ErrorState
          message={bookingsQuery.error.message}
          onRetry={() => void bookingsQuery.refetch()}
        />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No Bookings Found"
          description="No bookings match the selected filters."
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference / Submitted</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Manager</TableHead>
                <TableHead>Package &amp; Event</TableHead>
                <TableHead>Date / Guests</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.map((b) => {
                const customer =
                  typeof b.customer === "object" ? b.customer : null;
                const manager =
                  typeof b.manager === "object" ? b.manager : null;
                return (
                  <TableRow key={b._id}>
                    <TableCell>
                      <p className="font-mono text-xs font-semibold">
                        #{b._id.slice(-8).toUpperCase()}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(b.createdAt)}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="font-semibold text-sm">{customer?.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {customer?.email}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm">
                      {manager?.name || "Manager"}
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-sm">
                        {b.packageSnapshot.packageName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {b.eventType}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs">
                      <p>{formatDate(b.eventDate)}</p>
                      <p className="font-mono">{b.guestCount} guests</p>
                    </TableCell>
                    <TableCell className="font-mono font-semibold text-primary">
                      {formatBdt(b.totalBookingAmount)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <BookingStatusBadge status={b.bookingStatus} />
                        <PaymentStatusBadge status={b.paymentStatus} />
                        {b.isFlagged ? (
                          <Badge variant="destructive" className="w-fit text-[10px]">
                            <AlertTriangle className="h-3 w-3" />
                            Flagged
                          </Badge>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setInspectBooking(b);
                          setModFlagged(Boolean(b.isFlagged));
                          setModNotes(b.adminNotes || "");
                          setAssignManagerId(
                            typeof b.manager === "object"
                              ? b.manager.id || b.manager._id || ""
                              : b.manager
                          );
                        }}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog
        open={Boolean(inspectBooking)}
        onOpenChange={(open) => !open && setInspectBooking(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {inspectBooking?.packageSnapshot.packageName}
            </DialogTitle>
            <DialogDescription>
              Booking ID: {inspectBooking?._id}
            </DialogDescription>
          </DialogHeader>
          {inspectBooking ? (
            <div className="space-y-3 text-sm">
              <p>
                <strong>Event:</strong> {inspectBooking.eventType} on{" "}
                {formatDate(inspectBooking.eventDate)}
              </p>
              <div className="rounded-xl border border-border p-3 space-y-2">
                <Label>Responsible Manager</Label>
                <div className="flex gap-2">
                  <Select
                    value={assignManagerId}
                    onValueChange={setAssignManagerId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select manager" />
                    </SelectTrigger>
                    <SelectContent>
                      {managers.map((manager) => {
                        const uid =
                          typeof manager.user === "object"
                            ? manager.user.id || manager.user._id || ""
                            : manager.user;
                        return (
                          <SelectItem key={manager._id} value={uid}>
                            {manager.businessName}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    disabled={
                      assignMutation.isPending ||
                      !assignManagerId ||
                      ["Rejected", "Cancelled", "Completed"].includes(
                        inspectBooking.bookingStatus
                      ) ||
                      assignManagerId ===
                        (typeof inspectBooking.manager === "object"
                          ? inspectBooking.manager.id ||
                            inspectBooking.manager._id
                          : inspectBooking.manager)
                    }
                    onClick={() =>
                      assignMutation.mutate({
                        id: inspectBooking._id,
                        managerId: assignManagerId,
                      })
                    }
                  >
                    Assign
                  </Button>
                </div>
              </div>
              <p>
                <strong>Location:</strong> {inspectBooking.eventLocation}
              </p>
              <p>
                <strong>Snapshot Price:</strong>{" "}
                {formatBdt(inspectBooking.packagePriceSnapshot)} ×{" "}
                {inspectBooking.guestCount} guests ={" "}
                <strong className="text-primary">
                  {formatBdt(inspectBooking.totalBookingAmount)}
                </strong>
              </p>
              {inspectBooking.specialInstructions ? (
                <p>
                  <strong>Instructions:</strong>{" "}
                  {inspectBooking.specialInstructions}
                </p>
              ) : null}

              <div className="border-t border-border pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="mod-flag" className="flex items-center gap-1.5">
                    <ShieldAlert className="h-4 w-4 text-destructive" />
                    Flag Suspicious / Reported Issue
                  </Label>
                  <Switch
                    id="mod-flag"
                    checked={modFlagged}
                    onCheckedChange={setModFlagged}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mod-notes">Compliance / Issue Notes</Label>
                  <Textarea
                    id="mod-notes"
                    value={modNotes}
                    onChange={(e) => setModNotes(e.target.value)}
                    placeholder="Document reported issues or fraud review notes..."
                  />
                </div>
                <DialogFooter className="gap-2 pt-2">
                  {inspectBooking.bookingStatus === "Pending" ? (
                    <>
                      <Button
                        disabled={decisionMutation.isPending}
                        onClick={() =>
                          decisionMutation.mutate({
                            id: inspectBooking._id,
                            decision: "Approved",
                          })
                        }
                      >
                        <Check className="h-4 w-4" />
                        Approve
                      </Button>
                      <Button
                        variant="destructive"
                        disabled={decisionMutation.isPending}
                        onClick={() => {
                          setRejectTarget(inspectBooking);
                          setRejectionReason("");
                        }}
                      >
                        <X className="h-4 w-4" />
                        Reject
                      </Button>
                    </>
                  ) : null}
                  {inspectBooking.paymentStatus !== "Paid" &&
                  ["Approved", "Confirmed", "Preparation"].includes(
                    inspectBooking.bookingStatus
                  ) ? (
                    <Button
                      variant="destructive"
                      disabled={moderateMutation.isPending}
                      onClick={() =>
                        moderateMutation.mutate({
                          id: inspectBooking._id,
                          isFlagged: true,
                          adminNotes: modNotes,
                          action: "cancel_booking",
                        })
                      }
                    >
                      Cancel Approved Booking
                    </Button>
                  ) : null}
                  <Button
                    disabled={moderateMutation.isPending}
                    onClick={() =>
                      moderateMutation.mutate({
                        id: inspectBooking._id,
                        isFlagged: modFlagged,
                        adminNotes: modNotes,
                        action: "flag_only",
                      })
                    }
                  >
                    {moderateMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    Save Compliance Review
                  </Button>
                </DialogFooter>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && setRejectTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Booking Request</DialogTitle>
            <DialogDescription>
              Optionally provide a reason for the customer and assigned manager.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="booking-rejection">Rejection reason</Label>
            <Textarea
              id="booking-rejection"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. The selected event date is unavailable"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={decisionMutation.isPending}
              onClick={() =>
                rejectTarget &&
                decisionMutation.mutate({
                  id: rejectTarget._id,
                  decision: "Rejected",
                  reason: rejectionReason,
                })
              }
            >
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
