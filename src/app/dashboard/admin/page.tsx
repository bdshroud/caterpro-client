"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CalendarCheck,
  CheckCircle2,
  ChefHat,
  CreditCard,
  DollarSign,
  Package,
  Users,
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

export default function AdminOverviewPage() {
  const query = useQuery({
    queryKey: ["analytics", "admin"],
    queryFn: () => analyticsApi.getAdmin(),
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
          label="Total Customers"
          value={data.kpis.totalCustomers}
          icon={Users}
        />
        <KpiCard
          label="Catering Managers"
          value={data.kpis.totalManagers}
          hint={`${data.kpis.approvedManagers} active • ${data.kpis.pendingManagers} pending`}
          icon={ChefHat}
        />
        <KpiCard
          label="Active Packages"
          value={data.kpis.totalPackages}
          icon={Package}
        />
        <KpiCard
          label="Total Bookings"
          value={data.kpis.totalBookings}
          icon={CalendarCheck}
        />
        <KpiCard
          label="Completed Events"
          value={data.kpis.completedEvents}
          icon={CheckCircle2}
        />
        <KpiCard
          label="Platform Revenue"
          value={formatBdt(data.kpis.totalRevenueReceived)}
          hint="Verified SSLCommerz payments"
          icon={DollarSign}
        />
        <KpiCard
          label="Successful Payments"
          value={data.kpis.successfulTransactions}
          icon={CreditCard}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <MonthlyRevenueChart
          data={data.monthlyRevenue}
          title="Monthly Platform Revenue (BDT)"
        />
        <StatusDistributionChart
          data={data.bookingStatusDistribution}
          title="Booking Status Distribution"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <StatusDistributionChart
          data={data.paymentStatusDistribution.map((p) => ({
            status: p.status,
            count: p.count,
          }))}
          title="Payment Transaction Distribution"
        />
        <PopularPackagesChart data={data.mostPopularPackages} />
      </div>
    </div>
  );
}
