"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Users,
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
  Approved: { next: "Preparation", label: "Start Preparation" },
  Confirmed: { next: "Preparation", label: "Start Preparation" },
  Preparation: { next: "In Progress", label: "Mark In Progress" },
  "In Progress": { next: "Completed", label: "Mark Completed" },
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function ManagerEventsPage() {
  const queryClient = useQueryClient();
  const [transitionTarget, setTransitionTarget] = useState<{
    booking: Booking;
    nextStatus: "Preparation" | "In Progress" | "Completed";
  } | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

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

  const all = query.data?.data ?? [];
  const upcoming = all.filter((b) =>
    ["Approved", "Confirmed"].includes(b.bookingStatus)
  );
  const ongoing = all.filter((b) =>
    ["Preparation", "In Progress"].includes(b.bookingStatus)
  );
  const completed = all.filter((b) => b.bookingStatus === "Completed");
  const activeEvents = useMemo(
    () =>
      all.filter((b) =>
        ["Approved", "Confirmed", "Preparation", "In Progress", "Completed"].includes(
          b.bookingStatus
        )
      ),
    [all]
  );

  const eventsByDay = useMemo(() => {
    const map = new Map<string, Booking[]>();
    for (const evt of activeEvents) {
      const key = new Date(evt.eventDate).toISOString().slice(0, 10);
      const list = map.get(key) ?? [];
      list.push(evt);
      map.set(key, list);
    }
    return map;
  }, [activeEvents]);

  if (query.isLoading) return <DashboardSkeleton />;

  if (query.isError) {
    return (
      <ErrorState
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarCells: (number | null)[] = [
    ...Array.from({ length: firstDayOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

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
          Manage Events &amp; Schedule Calendar
        </h2>
        <p className="text-sm text-muted-foreground">
          Advance approved events strictly through Approved → Preparation → In
          Progress → Completed, or inspect your monthly schedule calendar.
        </p>
      </div>

      <Tabs defaultValue="upcoming">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="upcoming">
            Upcoming ({upcoming.length})
          </TabsTrigger>
          <TabsTrigger value="ongoing">
            Ongoing ({ongoing.length})
          </TabsTrigger>
          <TabsTrigger value="completed">
            Completed ({completed.length})
          </TabsTrigger>
          <TabsTrigger value="calendar">
            Event Calendar ({activeEvents.length})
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
        <TabsContent value="calendar">
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-primary">
                {calendarMonth.toLocaleString("en-US", {
                  month: "long",
                  year: "numeric",
                })}
              </h3>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setCalendarMonth(new Date(year, month - 1, 1))
                  }
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setCalendarMonth(new Date(year, month + 1, 1))
                  }
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {WEEKDAYS.map((day) => (
                <div key={day} className="py-1">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {calendarCells.map((dayNum, idx) => {
                if (!dayNum) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="min-h-[86px] rounded-xl bg-secondary/20"
                    />
                  );
                }
                const isoKey = `${year}-${String(month + 1).padStart(
                  2,
                  "0"
                )}-${String(dayNum).padStart(2, "0")}`;
                const dayEvents = eventsByDay.get(isoKey) ?? [];

                return (
                  <div
                    key={isoKey}
                    className={`min-h-[86px] rounded-xl border p-2 text-left ${
                      dayEvents.length > 0
                        ? "border-primary/40 bg-secondary/45"
                        : "border-border bg-card"
                    }`}
                  >
                    <span className="font-mono text-xs font-semibold text-foreground">
                      {dayNum}
                    </span>
                    <div className="mt-1 space-y-1">
                      {dayEvents.map((ev) => (
                        <div
                          key={ev._id}
                          className="rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground truncate"
                          title={`${ev.packageSnapshot.packageName} (${ev.guestCount} guests) — ${ev.bookingStatus}`}
                        >
                          {ev.packageSnapshot.packageName}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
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
