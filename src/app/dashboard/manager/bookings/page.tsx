"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Eye, Loader2, Utensils, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import {
  DashboardSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/shared/StateFeedback";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/shared/StatusBadge";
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
import { Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBdt, formatDate, getSafeImageSrc } from "@/lib/utils";
import { ApiClientError, bookingsApi } from "@/services/api";
import type { Booking } from "@/types";

export default function ManagerBookingsPage() {
  const queryClient = useQueryClient();
  const [inspectBooking, setInspectBooking] = useState<Booking | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Booking | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const query = useQuery({
    queryKey: ["bookings", "manager"],
    queryFn: () => bookingsApi.getManagerBookings({ limit: 50 }),
  });

  const decisionMutation = useMutation({
    mutationFn: ({
      id,
      decision,
      reason,
    }: {
      id: string;
      decision: "Confirmed" | "Rejected";
      reason?: string;
    }) =>
      bookingsApi.decision(id, {
        decision,
        ...(reason ? { rejectionReason: reason } : {}),
      }),
    onSuccess: (_res, vars) => {
      toast.success(
        vars.decision === "Confirmed"
          ? "Booking request accepted!"
          : "Booking request declined"
      );
      setRejectTarget(null);
      setRejectionReason("");
      void queryClient.invalidateQueries({ queryKey: ["bookings", "manager"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics", "manager"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Failed to process decision"
      );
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

  const bookings = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-primary">
          Booking Requests
        </h2>
        <p className="text-sm text-muted-foreground">
          Review incoming customer requests at fixed package pricing and accept
          or decline them.
        </p>
      </div>

      {bookings.length === 0 ? (
        <EmptyState
          title="No Booking Requests Yet"
          description="Incoming customer booking requests for your catering packages will appear here."
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Package &amp; Event</TableHead>
                <TableHead>Date &amp; Venue</TableHead>
                <TableHead>Guests &amp; Fixed Rate</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.map((b) => {
                const customer =
                  typeof b.customer === "object" ? b.customer : null;
                return (
                  <TableRow key={b._id}>
                    <TableCell>
                      <p className="font-semibold text-sm">
                        {customer?.name || "Customer"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {customer?.phone || customer?.email}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-sm">
                        {b.packageSnapshot.packageName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {b.eventType}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm">{formatDate(b.eventDate)}</p>
                      <p className="text-xs text-muted-foreground max-w-[180px] truncate">
                        {b.eventLocation}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="font-mono text-sm">
                        {b.guestCount} guests
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">
                        @ {formatBdt(b.packagePriceSnapshot)}
                      </p>
                    </TableCell>
                    <TableCell className="font-mono font-semibold text-primary">
                      {formatBdt(b.totalBookingAmount)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <BookingStatusBadge status={b.bookingStatus} />
                        <PaymentStatusBadge status={b.paymentStatus} />
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setInspectBooking(b)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        {b.bookingStatus === "Pending" ? (
                          <>
                            <Button
                              size="sm"
                              disabled={decisionMutation.isPending}
                              onClick={() =>
                                decisionMutation.mutate({
                                  id: b._id,
                                  decision: "Confirmed",
                                })
                              }
                            >
                              <Check className="h-3.5 w-3.5" />
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setRejectTarget(b)}
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                          </>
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

      {/* Inspect Booking Modal */}
      <Dialog
        open={Boolean(inspectBooking)}
        onOpenChange={(open) => !open && setInspectBooking(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {inspectBooking?.packageSnapshot.packageName}
            </DialogTitle>
            <DialogDescription>
              {inspectBooking?.eventType} •{" "}
              {formatDate(inspectBooking?.eventDate)}
            </DialogDescription>
          </DialogHeader>
          {inspectBooking ? (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-1 gap-3 rounded-xl bg-secondary/50 p-3.5 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Event Venue</p>
                  <p className="font-medium">{inspectBooking.eventLocation}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Fixed Package Rate &amp; Total
                  </p>
                  <p className="font-mono">
                    {inspectBooking.guestCount} guests ×{" "}
                    {formatBdt(inspectBooking.packagePriceSnapshot)} ={" "}
                    <strong className="text-primary">
                      {formatBdt(inspectBooking.totalBookingAmount)}
                    </strong>
                  </p>
                </div>
              </div>

              {inspectBooking.specialInstructions ? (
                <div className="rounded-xl border border-border p-3">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Customer Instructions
                  </p>
                  <p className="mt-1">{inspectBooking.specialInstructions}</p>
                </div>
              ) : null}

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  Included Menu Items (
                  {inspectBooking.packageSnapshot.includedMenuItems.length})
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 max-h-60 overflow-y-auto">
                  {inspectBooking.packageSnapshot.includedMenuItems.map(
                    (item, idx) => (
                      <div
                        key={`${item.name}-${idx}`}
                        className="flex items-center gap-2.5 rounded-xl border border-border p-2"
                      >
                        {item.image ? (
                          <img
                            src={getSafeImageSrc(item.image)}
                            alt={item.name}
                            className="h-11 w-12 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-12 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary/60">
                            <Utensils className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <Badge variant="secondary" className="text-[10px]">
                            {item.foodCategory}
                          </Badge>
                          <p className="mt-0.5 truncate text-xs font-semibold">
                            {item.name}
                          </p>
                        </div>
                      </div>
                    )
                  )}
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
            <DialogTitle>Decline Booking Request</DialogTitle>
            <DialogDescription>
              Provide a clear reason so the customer knows why this date or
              request cannot be fulfilled.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="rej-reason">Reason</Label>
            <Textarea
              id="rej-reason"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Kitchen capacity fully booked on this date"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Back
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
              {decisionMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
