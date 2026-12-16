"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, DollarSign } from "lucide-react";
import { KpiCard } from "@/components/dashboard/KpiCard";
import {
  DashboardSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/shared/StateFeedback";
import { PaymentStatusBadge } from "@/components/shared/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBdt, formatDate, formatDateTime } from "@/lib/utils";
import { paymentsApi } from "@/services/api";

export default function ManagerPaymentsPage() {
  const query = useQuery({
    queryKey: ["payments", "manager"],
    queryFn: () => paymentsApi.getManagerPayments(),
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

  const { payments, awaitingPaymentBookings, summary } = query.data!.data;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl font-bold text-primary">
          Payments &amp; Verified Settlements
        </h2>
        <p className="text-sm text-muted-foreground">
          Only server-verified SSLCommerz transactions count toward received
          revenue.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          label="Total Received Revenue"
          value={formatBdt(summary.totalReceivedRevenue)}
          icon={DollarSign}
        />
        <KpiCard
          label="Successful Transactions"
          value={summary.successfulTransactions}
          icon={CheckCircle2}
        />
        <KpiCard
          label="Completed Awaiting Payment"
          value={summary.pendingPaymentsCount}
          icon={Clock}
        />
      </div>

      {awaitingPaymentBookings.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl text-primary">
              Completed Events Awaiting Customer Payment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Package</TableHead>
                  <TableHead>Event Date</TableHead>
                  <TableHead>Amount Due</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {awaitingPaymentBookings.map((b) => {
                  const customer =
                    typeof b.customer === "object" ? b.customer : null;
                  return (
                    <TableRow key={b._id}>
                      <TableCell>
                        <p className="font-medium">{customer?.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {customer?.phone || customer?.email}
                        </p>
                      </TableCell>
                      <TableCell>{b.packageSnapshot.packageName}</TableCell>
                      <TableCell>{formatDate(b.eventDate)}</TableCell>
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

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl text-primary">
            Transaction Ledger
          </CardTitle>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <EmptyState
              title="No Transactions Yet"
              description="Verified customer payments via SSLCommerz will appear in this ledger."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Transaction ID</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Booking</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => {
                  const customer =
                    typeof p.customer === "object" ? p.customer : null;
                  const booking =
                    typeof p.booking === "object" ? p.booking : null;
                  return (
                    <TableRow key={p._id}>
                      <TableCell className="font-mono text-xs">
                        {p.transactionId}
                      </TableCell>
                      <TableCell>{customer?.name || "Customer"}</TableCell>
                      <TableCell>
                        {booking?.packageSnapshot?.packageName || "Catering Event"}
                      </TableCell>
                      <TableCell>{p.paymentMethod}</TableCell>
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}
