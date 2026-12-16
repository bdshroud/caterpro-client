"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  DollarSign,
  Package,
} from "lucide-react";
import {
  MonthlyRevenueChart,
  PopularPackagesChart,
  StatusDistributionChart,
} from "@/components/dashboard/AnalyticsCharts";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { DashboardSkeleton, ErrorState } from "@/components/shared/StateFeedback";
import { formatBdt } from "@/lib/utils";
import { analyticsApi } from "@/services/api";

export default function ManagerOverviewPage() {
  const query = useQuery({
    queryKey: ["analytics", "manager"],
    queryFn: () => analyticsApi.getManager(),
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

  const data = query.data!.data;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Active Packages"
          value={data.kpis.totalPackages}
          icon={Package}
        />
        <KpiCard
          label="Pending Requests"
          value={data.kpis.bookingRequests}
          icon={ClipboardList}
        />
        <KpiCard
          label="Confirmed Bookings"
          value={data.kpis.confirmedBookings}
          icon={CalendarCheck}
        />
        <KpiCard
          label="Completed Events"
          value={data.kpis.completedEvents}
          icon={CheckCircle2}
        />
        <KpiCard
          label="Awaiting Payment"
          value={data.kpis.completedAwaitingPayment}
          hint="Completed events pending settlement"
          icon={Clock}
        />
        <KpiCard
          label="Verified Revenue"
          value={formatBdt(data.kpis.totalRevenueReceived)}
          hint="From verified SSLCommerz settlements"
          icon={DollarSign}
        />
        <KpiCard
          label="Paid Transactions"
          value={data.kpis.successfulTransactions}
          icon={CreditCard}
        />
        <KpiCard
          label="Total Bookings"
          value={data.kpis.totalBookings}
          icon={ClipboardList}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <MonthlyRevenueChart data={data.monthlyRevenue} />
        <StatusDistributionChart
          data={data.bookingStatusDistribution}
          title="Booking Status Distribution"
        />
      </div>

      <PopularPackagesChart data={data.mostPopularPackages} />
    </div>
  );
}
