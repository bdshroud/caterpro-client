"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, CreditCard, Search, XCircle } from "lucide-react";
import { MonthlyRevenueChart } from "@/components/dashboard/AnalyticsCharts";
import { KpiCard } from "@/components/dashboard/KpiCard";
import {
  DashboardSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/shared/StateFeedback";
import { PaymentStatusBadge } from "@/components/shared/StatusBadge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { formatBdt, formatDateTime } from "@/lib/utils";
import { analyticsApi, paymentsApi } from "@/services/api";

export default function AdminTransactionsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const txQuery = useQuery({
    queryKey: ["admin", "transactions", search, statusFilter],
    queryFn: () =>
      paymentsApi.adminList({
        search,
        transactionStatus: statusFilter,
        limit: 50,
      }),
  });

  const analyticsQuery = useQuery({
    queryKey: ["analytics", "admin"],
    queryFn: () => analyticsApi.getAdmin(),
  });

  if (txQuery.isLoading) return <DashboardSkeleton />;

  if (txQuery.isError) {
    return (
      <ErrorState
        message={txQuery.error.message}
        onRetry={() => void txQuery.refetch()}
      />
    );
  }

  const { payments, stats } = txQuery.data!.data;
  const statMap = new Map(stats.map((s) => [s._id, s]));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl font-bold text-primary">
          Platform Transactions &amp; Revenue
        </h2>
        <p className="text-sm text-muted-foreground">
          Audit every SSLCommerz session, server verification reference, and
          revenue stream.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Successful (Paid)"
          value={formatBdt(statMap.get("Paid")?.amount ?? 0)}
          hint={`${statMap.get("Paid")?.count ?? 0} verified transactions`}
          icon={CheckCircle2}
        />
        <KpiCard
          label="Pending Sessions"
          value={statMap.get("Pending")?.count ?? 0}
          icon={Clock}
        />
        <KpiCard
          label="Failed / Cancelled"
          value={
            (statMap.get("Failed")?.count ?? 0) +
            (statMap.get("Cancelled")?.count ?? 0)
          }
          icon={XCircle}
        />
        <KpiCard
          label="Refunded"
          value={statMap.get("Refunded")?.count ?? 0}
          icon={CreditCard}
        />
      </div>

      {analyticsQuery.data ? (
        <MonthlyRevenueChart
          data={analyticsQuery.data.data.monthlyRevenue}
          title="Verified Platform Revenue by Month"
        />
      ) : null}

      <Card className="p-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Transaction ID or Gateway Ref..."
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="Paid">Paid</SelectItem>
            <SelectItem value="Pending">Pending</SelectItem>
            <SelectItem value="Failed">Failed</SelectItem>
            <SelectItem value="Cancelled">Cancelled</SelectItem>
            <SelectItem value="Refunded">Refunded</SelectItem>
          </SelectContent>
        </Select>
      </Card>

      {payments.length === 0 ? (
        <EmptyState
          title="No Transactions Found"
          description="No payment records matched your filters."
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Transaction ID</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Manager</TableHead>
                <TableHead>Booking</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((p) => {
                const customer =
                  typeof p.customer === "object" ? p.customer : null;
                const manager =
                  typeof p.manager === "object" ? p.manager : null;
                const booking =
                  typeof p.booking === "object" ? p.booking : null;
                return (
                  <TableRow key={p._id}>
                    <TableCell className="font-mono text-xs font-medium">
                      {p.transactionId}
                    </TableCell>
                    <TableCell className="text-sm">{customer?.name}</TableCell>
                    <TableCell className="text-sm">{manager?.name}</TableCell>
                    <TableCell className="text-sm">
                      {booking?.packageSnapshot?.packageName || "Catering Event"}
                    </TableCell>
                    <TableCell className="text-xs">{p.paymentMethod}</TableCell>
                    <TableCell className="font-mono font-semibold text-primary">
                      {formatBdt(p.amount)}
                    </TableCell>
                    <TableCell>
                      <PaymentStatusBadge status={p.transactionStatus} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(p.paymentTimestamp || p.createdAt)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
