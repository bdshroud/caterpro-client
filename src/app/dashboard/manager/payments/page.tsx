"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, DollarSign, Eye } from "lucide-react";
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
import type { PaymentRecord } from "@/types";

export default function ManagerPaymentsPage() {
  const [inspectPayment, setInspectPayment] = useState<PaymentRecord | null>(
    null
  );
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
                  <TableHead className="text-right">Details</TableHead>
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
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(inspectPayment)}
        onOpenChange={(open) => !open && setInspectPayment(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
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
