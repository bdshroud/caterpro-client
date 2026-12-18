"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, CreditCard, Eye, Search, XCircle } from "lucide-react";
import { MonthlyRevenueChart } from "@/components/dashboard/AnalyticsCharts";
import { KpiCard } from "@/components/dashboard/KpiCard";
import {
  DashboardSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/shared/StateFeedback";
import { PaymentStatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { formatBdt, formatDate, formatDateTime } from "@/lib/utils";
import { analyticsApi, paymentsApi } from "@/services/api";
import type { PaymentRecord } from "@/types";

export default function AdminTransactionsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [inspectPayment, setInspectPayment] = useState<PaymentRecord | null>(
    null
  );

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

  const { payments, stats, awaitingPaymentBookings } = txQuery.data!.data;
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

      {awaitingPaymentBookings.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl text-primary">
              Completed Bookings Awaiting Customer Payment (
              {awaitingPaymentBookings.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Manager</TableHead>
                  <TableHead>Package</TableHead>
                  <TableHead>Event Date</TableHead>
                  <TableHead>Amount Due</TableHead>
                  <TableHead>Payment Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {awaitingPaymentBookings.map((b) => {
                  const customer =
                    typeof b.customer === "object" ? b.customer : null;
                  const manager =
                    typeof b.manager === "object" ? b.manager : null;
                  return (
                    <TableRow key={b._id}>
                      <TableCell>
                        <p className="font-medium text-sm">{customer?.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {customer?.email}
                        </p>
                      </TableCell>
                      <TableCell className="text-sm">{manager?.name}</TableCell>
                      <TableCell className="text-sm">
                        {b.packageSnapshot.packageName}
                      </TableCell>
                      <TableCell className="text-xs">
                        {formatDate(b.eventDate)}
                      </TableCell>
                      <TableCell className="font-mono font-semibold text-primary">
                        {formatBdt(b.totalBookingAmount)}
                      </TableCell>
                      <TableCell>
                        <PaymentStatusBadge status={b.paymentStatus} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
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
                <TableHead className="text-right">Details</TableHead>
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
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setInspectPayment(p)}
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
        open={Boolean(inspectPayment)}
        onOpenChange={(open) => !open && setInspectPayment(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transaction Audit Details</DialogTitle>
            <DialogDescription className="font-mono text-xs">
              {inspectPayment?.transactionId}
            </DialogDescription>
          </DialogHeader>
          {inspectPayment ? (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <PaymentStatusBadge status={inspectPayment.transactionStatus} />
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-mono font-semibold text-primary">
                  {formatBdt(inspectPayment.amount)} ({inspectPayment.currency})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Gateway &amp; Method</span>
                <span>
                  {inspectPayment.paymentGateway} •{" "}
                  {inspectPayment.paymentMethod}
                </span>
              </div>
              {inspectPayment.gatewayTransactionRef ? (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Gateway Val ID</span>
                  <span className="font-mono text-xs">
                    {inspectPayment.gatewayTransactionRef}
                  </span>
                </div>
              ) : null}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Timestamp</span>
                <span>
                  {formatDateTime(
                    inspectPayment.paymentTimestamp || inspectPayment.createdAt
                  )}
                </span>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
