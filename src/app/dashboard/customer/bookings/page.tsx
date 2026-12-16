"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, Eye, Loader2, XCircle } from "lucide-react";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatBdt, formatDate, formatDateTime } from "@/lib/utils";
import { ApiClientError, bookingsApi, paymentsApi } from "@/services/api";

export default function CustomerBookingsPage() {
  const queryClient = useQueryClient();
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [payingBookingId, setPayingBookingId] = useState<string | null>(null);

  const bookingsQuery = useQuery({
    queryKey: ["bookings", "customer"],
    queryFn: () => bookingsApi.getMyBookings({ limit: 50 }),
  });

  const paymentsQuery = useQuery({
    queryKey: ["payments", "customer"],
    queryFn: () => paymentsApi.getMyPayments(),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => bookingsApi.cancel(id),
    onSuccess: () => {
      toast.success("Pending booking cancelled");
      setCancelTargetId(null);
      void queryClient.invalidateQueries({ queryKey: ["bookings", "customer"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics", "customer"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError ? err.message : "Could not cancel booking"
      );
      setCancelTargetId(null);
    },
  });

  async function handleInitiatePayment(bookingId: string) {
    setPayingBookingId(bookingId);
    try {
      const res = await paymentsApi.initiate(bookingId);
      window.location.assign(res.data.gatewayUrl);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not initialize SSLCommerz session"
      );
      setPayingBookingId(null);
    }
  }

  if (bookingsQuery.isLoading) return <DashboardSkeleton />;

  if (bookingsQuery.isError) {
    return (
      <ErrorState
        message={bookingsQuery.error.message}
        onRetry={() => void bookingsQuery.refetch()}
      />
    );
  }

  const bookings = bookingsQuery.data?.data ?? [];
  const payments = paymentsQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-3xl font-bold text-primary">
            My Bookings &amp; Payments
          </h2>
          <p className="text-sm text-muted-foreground">
            Track kitchen progress and settle full payment securely once events
            are Completed.
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/customer/packages">Book New Package</Link>
        </Button>
      </div>

      <Tabs defaultValue="bookings">
        <TabsList>
          <TabsTrigger value="bookings">
            Bookings ({bookings.length})
          </TabsTrigger>
          <TabsTrigger value="payments">
            Payment History ({payments.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="bookings">
          {bookings.length === 0 ? (
            <EmptyState
              title="No Bookings Found"
              description="Submit your first catering request from our package catalog."
              action={
                <Button asChild>
                  <Link href="/packages">Browse Packages</Link>
                </Button>
              }
            />
          ) : (
            <Card className="overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Package</TableHead>
                    <TableHead>Event Date</TableHead>
                    <TableHead>Guests</TableHead>
                    <TableHead>Total Amount</TableHead>
                    <TableHead>Booking Status</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bookings.map((b) => {
                    const canPay =
                      b.bookingStatus === "Completed" &&
                      b.paymentStatus !== "Paid";
                    const canCancel = b.bookingStatus === "Pending";

                    return (
                      <TableRow key={b._id}>
                        <TableCell>
                          <p className="font-semibold text-foreground">
                            {b.packageSnapshot.packageName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {b.eventType}
                          </p>
                        </TableCell>
                        <TableCell className="text-sm">
                          {formatDate(b.eventDate)}
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {b.guestCount}
                        </TableCell>
                        <TableCell className="font-mono font-semibold text-primary">
                          {formatBdt(b.totalBookingAmount)}
                        </TableCell>
                        <TableCell>
                          <BookingStatusBadge status={b.bookingStatus} />
                        </TableCell>
                        <TableCell>
                          <PaymentStatusBadge status={b.paymentStatus} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="outline" asChild>
                              <Link href={`/dashboard/customer/bookings/${b._id}`}>
                                <Eye className="h-3.5 w-3.5" />
                                Details
                              </Link>
                            </Button>
                            {canPay ? (
                              <Button
                                size="sm"
                                variant="accent"
                                disabled={payingBookingId === b._id}
                                onClick={() => void handleInitiatePayment(b._id)}
                              >
                                {payingBookingId === b._id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <CreditCard className="h-3.5 w-3.5" />
                                )}
                                Pay Now
                              </Button>
                            ) : null}
                            {canCancel ? (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive hover:text-destructive"
                                onClick={() => setCancelTargetId(b._id)}
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Cancel
                              </Button>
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
        </TabsContent>

        <TabsContent value="payments">
          {payments.length === 0 ? (
            <EmptyState
              title="No Payment Records Yet"
              description="Payment sessions appear here once an event is completed and you initiate checkout."
            />
          ) : (
            <Card className="overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Transaction ID</TableHead>
                    <TableHead>Package / Event</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((p) => {
                    const booking =
                      typeof p.booking === "object" ? p.booking : null;
                    return (
                      <TableRow key={p._id}>
                        <TableCell className="font-mono text-xs font-medium">
                          {p.transactionId}
                        </TableCell>
                        <TableCell>
                          <p className="font-medium text-sm">
                            {booking?.packageSnapshot?.packageName || "Catering Event"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {booking?.eventType || ""}
                          </p>
                        </TableCell>
                        <TableCell className="text-sm">{p.paymentMethod}</TableCell>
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
        </TabsContent>
      </Tabs>

      <AlertDialog
        open={Boolean(cancelTargetId)}
        onOpenChange={(open) => !open && setCancelTargetId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Pending Booking?</AlertDialogTitle>
            <AlertDialogDescription>
              This will withdraw your pending catering request. Cancelled
              requests cannot be reopened.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Booking</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                cancelTargetId && cancelMutation.mutate(cancelTargetId)
              }
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {cancelMutation.isPending ? "Cancelling..." : "Yes, Cancel Request"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
