"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  Handshake,
  Package,
} from "lucide-react";
import { KpiCard } from "@/components/dashboard/KpiCard";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBdt, formatDate } from "@/lib/utils";
import { analyticsApi } from "@/services/api";

export default function CustomerOverviewPage() {
  const analyticsQuery = useQuery({
    queryKey: ["analytics", "customer"],
    queryFn: () => analyticsApi.getCustomer(),
  });

  if (analyticsQuery.isLoading) return <DashboardSkeleton />;

  if (analyticsQuery.isError) {
    return (
      <ErrorState
        message={analyticsQuery.error.message}
        onRetry={() => void analyticsQuery.refetch()}
      />
    );
  }

  const data = analyticsQuery.data!.data;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          label="Total Bookings"
          value={data.kpis.totalBookings}
          icon={Package}
        />
        <KpiCard
          label="Pending Requests"
          value={data.kpis.pendingRequests}
          icon={Clock}
        />
        <KpiCard
          label="Confirmed"
          value={data.kpis.confirmedBookings}
          icon={CalendarCheck}
        />
        <KpiCard
          label="Completed Events"
          value={data.kpis.completedEvents}
          icon={CheckCircle2}
        />
        <KpiCard
          label="Total Paid"
          value={formatBdt(data.kpis.totalAmountPaid)}
          icon={CreditCard}
        />
      </div>

      <Card className="bg-secondary/50 p-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Handshake className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-primary">
              Own a Catering Kitchen?
            </h2>
            <p className="text-sm text-muted-foreground">
              Submit your business application for admin review to become an
              approved CaterPro Catering Manager.
            </p>
          </div>
        </div>
        <Button variant="outline" asChild className="shrink-0">
          <Link href="/dashboard/customer/partner">Partner Application</Link>
        </Button>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-2xl text-primary">Recent Bookings</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard/customer/bookings">
              View All
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {data.recentBookings.length === 0 ? (
            <EmptyState
              title="No Catering Bookings Yet"
              description="Explore our verified wedding, corporate, and social packages to request your first event."
              action={
                <Button asChild>
                  <Link href="/dashboard/customer/packages">
                    Explore Packages
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-border">
              {data.recentBookings.map((booking) => (
                <div
                  key={booking._id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <Link
                      href={`/dashboard/customer/bookings/${booking._id}`}
                      className="font-semibold text-foreground hover:text-primary hover:underline"
                    >
                      {booking.packageSnapshot.packageName}
                    </Link>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {booking.eventType} • {formatDate(booking.eventDate)} •{" "}
                      {booking.guestCount} guests
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-semibold text-primary">
                      {formatBdt(booking.totalBookingAmount)}
                    </span>
                    <BookingStatusBadge status={booking.bookingStatus} />
                    <PaymentStatusBadge status={booking.paymentStatus} />
                    <Button size="sm" variant="outline" asChild>
                      <Link href={`/dashboard/customer/bookings/${booking._id}`}>
                        Details
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
