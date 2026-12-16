"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Calendar, MapPin, Users } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatBdt, formatDate } from "@/lib/utils";
import { ApiClientError, bookingsApi } from "@/services/api";
import type { Booking } from "@/types";

const NEXT_STAGE_MAP: Record<
  string,
  { next: "Preparation" | "In Progress" | "Completed"; label: string }
> = {
  Confirmed: { next: "Preparation", label: "Start Preparation" },
  Preparation: { next: "In Progress", label: "Mark In Progress" },
  "In Progress": { next: "Completed", label: "Mark Completed" },
};

export default function ManagerEventsPage() {
  const queryClient = useQueryClient();
  const [transitionTarget, setTransitionTarget] = useState<{
    booking: Booking;
    nextStatus: "Preparation" | "In Progress" | "Completed";
  } | null>(null);

  const query = useQuery({
    queryKey: ["bookings", "manager"],
    queryFn: () => bookingsApi.getManagerBookings({ limit: 100 }),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "Preparation" | "In Progress" | "Completed";
    }) => bookingsApi.updateStatus(id, { status }),
    onSuccess: (_res, vars) => {
      toast.success(`Event moved to ${vars.status}`);
      setTransitionTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["bookings", "manager"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics", "manager"] });
      void queryClient.invalidateQueries({ queryKey: ["payments", "manager"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not advance event status"
      );
      setTransitionTarget(null);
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

  const all = query.data?.data ?? [];
  const upcoming = all.filter((b) => b.bookingStatus === "Confirmed");
  const ongoing = all.filter((b) =>
    ["Preparation", "In Progress"].includes(b.bookingStatus)
  );
  const completed = all.filter((b) => b.bookingStatus === "Completed");

  const renderEventList = (items: Booking[], emptyText: string) => {
    if (items.length === 0) {
      return <EmptyState title="Nothing Here" description={emptyText} />;
    }

    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map((b) => {
          const customer =
            typeof b.customer === "object" ? b.customer : null;
          const nextAction = NEXT_STAGE_MAP[b.bookingStatus];

          return (
            <Card key={b._id} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <BookingStatusBadge status={b.bookingStatus} />
                  <PaymentStatusBadge status={b.paymentStatus} />
                </div>
                <div>
                  <h3 className="font-display text-2xl font-semibold text-primary">
                    {b.packageSnapshot.packageName}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Host: {customer?.name} ({customer?.phone || customer?.email})
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(b.eventDate)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {b.guestCount} guests
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {b.eventLocation}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="font-mono font-semibold text-primary">
                  {formatBdt(b.totalBookingAmount)}
                </span>
                {nextAction ? (
                  <Button
                    size="sm"
                    onClick={() =>
                      setTransitionTarget({
                        booking: b,
                        nextStatus: nextAction.next,
                      })
                    }
                  >
                    {nextAction.label}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    {b.paymentStatus === "Paid"
                      ? "Settled via SSLCommerz"
                      : "Awaiting customer payment"}
                  </span>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-primary">
          Manage Events Workflow
        </h2>
        <p className="text-sm text-muted-foreground">
          Advance confirmed events strictly through Confirmed → Preparation → In
          Progress → Completed. Payment unlocks only after completion.
        </p>
      </div>

      <Tabs defaultValue="upcoming">
        <TabsList>
          <TabsTrigger value="upcoming">
            Upcoming ({upcoming.length})
          </TabsTrigger>
          <TabsTrigger value="ongoing">
            Ongoing ({ongoing.length})
          </TabsTrigger>
          <TabsTrigger value="completed">
            Completed ({completed.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming">
          {renderEventList(
            upcoming,
            "No confirmed upcoming events waiting for kitchen preparation."
          )}
        </TabsContent>
        <TabsContent value="ongoing">
          {renderEventList(
            ongoing,
            "No events currently in Preparation or In Progress."
          )}
        </TabsContent>
        <TabsContent value="completed">
          {renderEventList(completed, "No completed events recorded yet.")}
        </TabsContent>
      </Tabs>

      <AlertDialog
        open={Boolean(transitionTarget)}
        onOpenChange={(open) => !open && setTransitionTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Advance Event to {transitionTarget?.nextStatus}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {transitionTarget?.nextStatus === "Completed"
                ? "Marking this event Completed notifies the customer and enables SSLCommerz full payment."
                : `This updates "${transitionTarget?.booking.packageSnapshot.packageName}" and notifies the customer immediately.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                transitionTarget &&
                statusMutation.mutate({
                  id: transitionTarget.booking._id,
                  status: transitionTarget.nextStatus,
                })
              }
            >
              {statusMutation.isPending ? "Updating..." : "Confirm Stage Update"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
