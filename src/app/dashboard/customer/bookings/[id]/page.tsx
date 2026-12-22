"use client";

import { use, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  Printer,
  Star,
  Users,
  Utensils,
  XCircle,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { DashboardSkeleton, ErrorState } from "@/components/shared/StateFeedback";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  formatBdt,
  formatDate,
  formatDateTime,
  getSafeImageSrc,
} from "@/lib/utils";
import { reviewFormSchema } from "@/schemas";
import { ApiClientError, bookingsApi, paymentsApi, reviewsApi } from "@/services/api";

const PROGRESS_STAGES = [
  "Pending",
  "Approved",
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
];

type ReviewValues = z.infer<typeof reviewFormSchema>;

export default function CustomerBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const queryClient = useQueryClient();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [paying, setPaying] = useState(false);
  const [selectedRating, setSelectedRating] = useState(5);

  const detailQuery = useQuery({
    queryKey: ["booking", id],
    queryFn: () => bookingsApi.getById(id),
  });

  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewFormSchema) as never,
    defaultValues: { rating: 5, reviewText: "" },
  });

  const cancelMutation = useMutation({
    mutationFn: () => bookingsApi.cancel(id),
    onSuccess: () => {
      toast.success("Booking cancelled");
      setConfirmCancel(false);
      void queryClient.invalidateQueries({ queryKey: ["booking", id] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError ? err.message : "Failed to cancel booking"
      );
      setConfirmCancel(false);
    },
  });

  const reviewMutation = useMutation({
    mutationFn: (values: ReviewValues) =>
      reviewsApi.create({
        bookingId: id,
        rating: values.rating,
        reviewText: values.reviewText,
      }),
    onSuccess: () => {
      toast.success("Thank you! Your review has been published.");
      void queryClient.invalidateQueries({ queryKey: ["booking", id] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError ? err.message : "Failed to submit review"
      );
    },
  });

  async function handlePayNow() {
    setPaying(true);
    try {
      const res = await paymentsApi.initiate(id);
      window.location.assign(res.data.gatewayUrl);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Payment initialization failed"
      );
      setPaying(false);
    }
  }

  if (detailQuery.isLoading) return <DashboardSkeleton />;

  if (detailQuery.isError || !detailQuery.data?.data.booking) {
    return (
      <ErrorState
        message={
          detailQuery.error instanceof Error
            ? detailQuery.error.message
            : "Booking not found"
        }
        onRetry={() => void detailQuery.refetch()}
      />
    );
  }

  const { booking, managerProfile, payments, review } = detailQuery.data.data;
  const stageIdx = PROGRESS_STAGES.indexOf(booking.bookingStatus);
  const canPay =
    booking.bookingStatus === "Completed" && booking.paymentStatus !== "Paid";
  const canReview =
    booking.bookingStatus === "Completed" &&
    booking.paymentStatus === "Paid" &&
    !review;

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/customer/bookings"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Bookings
      </Link>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <BookingStatusBadge status={booking.bookingStatus} />
            <PaymentStatusBadge status={booking.paymentStatus} />
          </div>
          <h2 className="mt-2 font-display text-3xl font-bold text-primary">
            {booking.packageSnapshot.packageName}
          </h2>
          <p className="text-sm text-muted-foreground">
            {booking.eventType} • Booked on {formatDate(booking.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap gap-3 no-print">
          {["Approved", "Confirmed", "Preparation", "In Progress", "Completed"].includes(
            booking.bookingStatus
          ) ? (
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Download Summary (PDF)
            </Button>
          ) : null}

          {booking.bookingStatus === "Pending" ? (
            <Button
              variant="destructive"
              onClick={() => setConfirmCancel(true)}
            >
              <XCircle className="h-4 w-4" />
              Cancel Request
            </Button>
          ) : null}

          {canPay ? (
            <Button
              variant="accent"
              size="lg"
              disabled={paying}
              onClick={() => void handlePayNow()}
            >
              {paying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Redirecting to SSLCommerz...
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4" />
                  Pay Full Amount ({formatBdt(booking.totalBookingAmount)})
                </>
              )}
            </Button>
          ) : null}
        </div>
      </div>

      {/* Event Progress Tracker */}
      {!["Rejected", "Cancelled"].includes(booking.bookingStatus) ? (
        <Card className="p-6">
          <h3 className="font-display text-xl font-semibold text-foreground mb-5">
            Event Progress Tracker
          </h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {PROGRESS_STAGES.map((stage, idx) => {
              const reached = stageIdx >= idx;
              return (
                <div
                  key={stage}
                  className={`rounded-xl border p-3.5 text-center transition ${
                    reached
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border bg-card text-muted-foreground"
                  }`}
                >
                  <CheckCircle2
                    className={`mx-auto h-5 w-5 ${
                      reached ? "text-primary" : "text-border"
                    }`}
                  />
                  <p className="mt-2 text-xs font-semibold">{stage}</p>
                </div>
              );
            })}
          </div>
        </Card>
      ) : (
        <Card className="border-red-200 bg-red-50/50 p-5 text-sm dark:border-red-900 dark:bg-red-950/30">
          <p className="font-semibold text-destructive">
            Booking {booking.bookingStatus}
          </p>
          {booking.rejectionReason ? (
            <p className="mt-1 text-muted-foreground">
              Reason: {booking.rejectionReason}
            </p>
          ) : null}
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl text-primary">
                Event Details &amp; Snapshotted Menu
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
                <div className="rounded-xl bg-secondary/50 p-3.5">
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" /> Event Date
                  </p>
                  <p className="mt-1 font-semibold">
                    {formatDate(booking.eventDate)}
                  </p>
                </div>
                <div className="rounded-xl bg-secondary/50 p-3.5">
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Users className="h-3.5 w-3.5" /> Guest Count
                  </p>
                  <p className="mt-1 font-mono font-semibold">
                    {booking.guestCount} Guests
                  </p>
                </div>
                <div className="rounded-xl bg-secondary/50 p-3.5">
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" /> Venue
                  </p>
                  <p className="mt-1 font-semibold">{booking.eventLocation}</p>
                </div>
              </div>

              {booking.specialInstructions ? (
                <div className="rounded-xl border border-border p-4 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Special Instructions
                  </p>
                  <p className="mt-1 text-foreground">
                    {booking.specialInstructions}
                  </p>
                </div>
              ) : null}

              <div>
                <h4 className="font-semibold text-sm text-foreground mb-3">
                  Locked Menu Courses (
                  {booking.packageSnapshot.includedMenuItems.length})
                </h4>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {booking.packageSnapshot.includedMenuItems.map((item, idx) => (
                    <div
                      key={`${item.name}-${idx}`}
                      className="flex items-center gap-3 rounded-xl border border-border p-2.5"
                    >
                      {item.image ? (
                        <img
                          src={getSafeImageSrc(item.image)}
                          alt={item.name}
                          className="h-12 w-14 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-14 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary/60">
                          <Utensils className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <Badge variant="secondary" className="text-[10px]">
                          {item.foodCategory}
                        </Badge>
                        <p className="mt-1 truncate text-sm font-medium">
                          {item.name}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Review Section */}
          {canReview ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl text-primary">
                  Share Your Event Review
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={handleSubmit((vals) => reviewMutation.mutate(vals))}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <Label>Rating</Label>
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => {
                            setSelectedRating(star);
                            setValue("rating", star);
                          }}
                          className="rounded-lg p-1 cursor-pointer"
                          aria-label={`Rate ${star} stars`}
                        >
                          <Star
                            className={`h-6 w-6 ${
                              star <= selectedRating
                                ? "fill-amber-500 text-amber-500"
                                : "text-border"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reviewText">Your Feedback</Label>
                    <Textarea
                      id="reviewText"
                      placeholder="How were the dishes, setup punctuality, and staff hospitality?"
                      {...register("reviewText")}
                    />
                    {errors.reviewText ? (
                      <p className="text-xs text-destructive">
                        {errors.reviewText.message}
                      </p>
                    ) : null}
                  </div>
                  <Button type="submit" disabled={reviewMutation.isPending}>
                    {reviewMutation.isPending
                      ? "Submitting..."
                      : "Submit Verified Review"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : review ? (
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-semibold text-primary">
                  Your Verified Review
                </h3>
                <div className="flex items-center gap-1 text-amber-500">
                  {Array.from({ length: review.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-500" />
                  ))}
                </div>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {review.reviewText}
              </p>
            </Card>
          ) : null}
        </div>

        {/* Right: Pricing & Payment History */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl text-primary">
                Price &amp; Settlement Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Price Per Person</span>
                <span className="font-mono font-medium">
                  {formatBdt(booking.packagePriceSnapshot)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Confirmed Guests</span>
                <span className="font-mono font-medium">
                  {booking.guestCount}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-3 text-base font-bold text-primary">
                <span>Total Booking Amount</span>
                <span className="font-mono">
                  {formatBdt(booking.totalBookingAmount)}
                </span>
              </div>
              <p className="rounded-lg bg-secondary/60 p-3 text-xs text-muted-foreground">
                {booking.paymentStatus === "Paid"
                  ? "Full payment has been verified and settled via SSLCommerz."
                  : booking.bookingStatus === "Completed"
                    ? "Your event is complete. Full payment is now unlocked."
                    : "Payment remains locked until your catering manager marks the event Completed."}
              </p>
            </CardContent>
          </Card>

          {managerProfile ? (
            <Card className="p-5 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                Assigned Caterer
              </p>
              <h4 className="font-display text-xl font-bold text-primary">
                {managerProfile.businessName}
              </h4>
              <p className="text-xs text-muted-foreground">
                {managerProfile.address} • {managerProfile.contactNumber}
              </p>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle className="text-xl text-primary">
                Transaction Attempts
              </CardTitle>
            </CardHeader>
            <CardContent>
              {payments.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No payment attempts recorded yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {payments.map((p) => (
                    <div
                      key={p._id}
                      className="rounded-xl border border-border p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold">
                          {p.transactionId}
                        </span>
                        <PaymentStatusBadge status={p.transactionStatus} />
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>{p.paymentMethod}</span>
                        <span className="font-mono font-semibold text-foreground">
                          {formatBdt(p.amount)}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDateTime(p.paymentTimestamp || p.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <AlertDialog open={confirmCancel} onOpenChange={setConfirmCancel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel This Pending Request?</AlertDialogTitle>
            <AlertDialogDescription>
              You can only cancel bookings while they are Pending. Once
              cancelled, you would need to submit a new request.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Request</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => cancelMutation.mutate()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {cancelMutation.isPending ? "Cancelling..." : "Cancel Booking"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
