"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Loader2,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  Users,
  Utensils,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { WishlistButton } from "@/components/packages/WishlistButton";
import { ErrorState, PackageGridSkeleton } from "@/components/shared/StateFeedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatBdt, formatDate, getSafeImageSrc } from "@/lib/utils";
import { useAuth } from "@/providers/AppProviders";
import { bookingFormSchema } from "@/schemas";
import { ApiClientError, bookingsApi, packagesApi } from "@/services/api";

type BookingFormValues = z.infer<typeof bookingFormSchema>;

export default function PackageDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);

  const detailQuery = useQuery({
    queryKey: ["package", id],
    queryFn: () => packagesApi.getByIdOrSlug(id),
  });

  const pkg = detailQuery.data?.data.package;
  const reviews = detailQuery.data?.data.reviews ?? [];

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema) as never,
    defaultValues: {
      eventType: "",
      eventDate: "",
      eventLocation: "",
      guestCount: 100,
      specialInstructions: "",
    },
  });

  const watchedGuests = Number(watch("guestCount") || 0);
  const estimatedTotal = pkg ? pkg.pricePerPerson * Math.max(0, watchedGuests) : 0;

  const bookingMutation = useMutation({
    mutationFn: (values: BookingFormValues) =>
      bookingsApi.create({
        packageId: pkg!._id,
        eventType: values.eventType,
        eventDate: values.eventDate,
        eventLocation: values.eventLocation,
        guestCount: values.guestCount,
        specialInstructions: values.specialInstructions,
      }),
    onSuccess: (res) => {
      toast.success("Booking request submitted! Awaiting caterer confirmation.");
      router.push(`/dashboard/customer/bookings/${res.data._id}`);
    },
    onError: (err) => {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Failed to submit booking request";
      toast.error(msg);
    },
  });

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <PackageGridSkeleton count={3} />
      </div>
    );
  }

  if (detailQuery.isError || !pkg) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <ErrorState
          title="Package Unavailable"
          message={
            detailQuery.error instanceof Error
              ? detailQuery.error.message
              : "This catering package could not be found."
          }
          onRetry={() => void detailQuery.refetch()}
        />
      </div>
    );
  }

  const category = typeof pkg.category === "object" ? pkg.category : null;
  const manager =
    typeof pkg.managerProfile === "object" ? pkg.managerProfile : null;

  const images =
    pkg.packageImages && pkg.packageImages.length > 0
      ? pkg.packageImages
      : ["/images/catering/royal-wedding.jpg"];

  const tomorrowIso = new Date(Date.now() + 86400000).toISOString().split("T")[0];

  function onSubmit(values: BookingFormValues) {
    if (!isAuthenticated) {
      toast.error("Please sign in as a customer to submit a booking request");
      router.push("/login");
      return;
    }
    if (user?.role !== "customer") {
      toast.error("Only Customer accounts can submit catering booking requests");
      return;
    }
    if (pkg && values.guestCount < pkg.minimumGuests) {
      toast.error(`This package requires at least ${pkg.minimumGuests} guests`);
      return;
    }
    bookingMutation.mutate(values);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/packages"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Catering Packages
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: Package Showcase & Menu */}
        <div className="space-y-8 lg:col-span-7">
          <div className="space-y-3">
            <div className="relative aspect-[16/10] overflow-hidden rounded-3xl border border-border bg-muted">
              <img
                src={getSafeImageSrc(images[selectedImageIdx] || images[0])}
                alt={pkg.packageName}
                className="h-full w-full object-cover"
              />
            </div>

            {images.length > 1 ? (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 transition cursor-pointer ${
                      selectedImageIdx === idx
                        ? "border-primary"
                        : "border-transparent opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={getSafeImageSrc(img)}
                      alt={`${pkg.packageName} view ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge variant="secondary">{category?.name || "Catering"}</Badge>
                {pkg.featuredStatus ? (
                  <Badge variant="accent">Featured Package</Badge>
                ) : null}
                {pkg.reviewCount > 0 ? (
                  <Badge variant="outline" className="gap-1">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    {pkg.averageRating.toFixed(1)} ({pkg.reviewCount} reviews)
                  </Badge>
                ) : null}
              </div>
              <WishlistButton packageId={pkg._id} className="h-9 w-9" />
            </div>

            <h1 className="font-display text-4xl font-bold text-primary sm:text-5xl">
              {pkg.packageName}
            </h1>

            <p className="text-base leading-relaxed text-muted-foreground">
              {pkg.description}
            </p>

            {pkg.additionalInfo ? (
              <div className="rounded-2xl border border-border bg-secondary/50 p-4 text-sm text-foreground">
                <span className="font-semibold text-primary">
                  Service Notes:{" "}
                </span>
                {pkg.additionalInfo}
              </div>
            ) : null}
          </div>

          {/* Complete Embedded Menu */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Utensils className="h-5 w-5 text-accent" />
              <h2 className="font-display text-3xl font-bold text-foreground">
                Included Menu ({pkg.includedMenuItems.length} Courses)
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {pkg.includedMenuItems.map((item, idx) => (
                <Card key={item._id || `${item.name}-${idx}`} className="overflow-hidden flex flex-col">
                  {item.image ? (
                    <div className="h-40 w-full overflow-hidden bg-muted">
                      <img
                        src={getSafeImageSrc(item.image)}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-24 w-full items-center justify-center bg-secondary/50 text-primary/45">
                      <Utensils className="h-7 w-7" />
                    </div>
                  )}
                  <div className="p-4 flex-1 flex flex-col">
                    <Badge variant="secondary" className="w-fit text-[11px]">
                      {item.foodCategory}
                    </Badge>
                    <h3 className="mt-2 font-display text-xl font-semibold text-foreground">
                      {item.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground flex-1">
                      {item.description}
                    </p>
                    {item.additionalInfo ? (
                      <p className="mt-2 text-[11px] font-medium text-primary">
                        {item.additionalInfo}
                      </p>
                    ) : null}
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Manager / Business Info */}
          {manager ? (
            <Card className="p-6 bg-secondary/40">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                Verified Catering Partner
              </p>
              <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
                <img
                  src={getSafeImageSrc(manager.businessImage)}
                  alt={manager.businessName || "Caterer"}
                  className="h-16 w-16 rounded-2xl object-cover border border-border"
                />
                <div className="space-y-1 flex-1">
                  <h3 className="font-display text-2xl font-bold text-primary">
                    {manager.businessName}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {manager.businessDescription}
                  </p>
                  <div className="flex flex-wrap gap-4 pt-1 text-xs text-muted-foreground">
                    {manager.address ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-accent" />
                        {manager.address}
                      </span>
                    ) : null}
                    {manager.contactNumber ? (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5 text-primary" />
                        {manager.contactNumber}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </Card>
          ) : null}

          {/* Verified Reviews */}
          <div className="space-y-4">
            <h2 className="font-display text-3xl font-bold text-foreground">
              Customer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No reviews yet for this package. Customers can review once an
                event is completed and paid.
              </p>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => {
                  const reviewer =
                    typeof rev.customer === "object" ? rev.customer : null;
                  return (
                    <Card key={rev._id} className="p-4">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-sm text-foreground">
                          {reviewer?.name || "Verified Guest"}
                        </p>
                        <div className="flex items-center gap-1 text-amber-500">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} className="h-3.5 w-3.5 fill-amber-500" />
                          ))}
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {rev.reviewText}
                      </p>
                      <p className="mt-2 text-[11px] text-muted-foreground">
                        {formatDate(rev.createdAt)}
                      </p>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Booking Card */}
        <div className="lg:col-span-5">
          <Card className="sticky top-24 border-primary/20 shadow-lg">
            <CardHeader className="border-b border-border bg-secondary/45">
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Fixed Package Rate
                  </p>
                  <CardTitle className="mt-1 font-mono text-3xl text-primary">
                    {formatBdt(pkg.pricePerPerson)}{" "}
                    <span className="font-sans text-sm font-normal text-muted-foreground">
                      / person
                    </span>
                  </CardTitle>
                </div>
                <Badge variant="outline" className="gap-1">
                  <Users className="h-3.5 w-3.5 text-primary" />
                  Min {pkg.minimumGuests}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="pt-6 space-y-5">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="eventType">Event Type</Label>
                  <Input
                    id="eventType"
                    placeholder="e.g. Wedding Reception, Corporate AGM, Birthday"
                    {...register("eventType")}
                  />
                  {errors.eventType ? (
                    <p className="text-xs text-destructive">
                      {errors.eventType.message}
                    </p>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="eventDate">Event Date</Label>
                    <div className="relative">
                      <Calendar className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="eventDate"
                        type="date"
                        min={tomorrowIso}
                        className="pl-9"
                        {...register("eventDate")}
                      />
                    </div>
                    {errors.eventDate ? (
                      <p className="text-xs text-destructive">
                        {errors.eventDate.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="guestCount">
                      Guest Count (min {pkg.minimumGuests})
                    </Label>
                    <Input
                      id="guestCount"
                      type="number"
                      min={pkg.minimumGuests}
                      {...register("guestCount")}
                    />
                    {errors.guestCount ? (
                      <p className="text-xs text-destructive">
                        {errors.guestCount.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="eventLocation">Event Venue / Address</Label>
                  <Input
                    id="eventLocation"
                    placeholder="Hall name, road, area, Dhaka"
                    {...register("eventLocation")}
                  />
                  {errors.eventLocation ? (
                    <p className="text-xs text-destructive">
                      {errors.eventLocation.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="specialInstructions">
                    Special Instructions (Optional)
                  </Label>
                  <Textarea
                    id="specialInstructions"
                    placeholder="Serving time, dietary notes, buffet setup instructions..."
                    {...register("specialInstructions")}
                  />
                </div>

                <div className="rounded-xl border border-border bg-secondary/50 p-4 space-y-2 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>
                      {formatBdt(pkg.pricePerPerson)} ×{" "}
                      {Math.max(0, watchedGuests)} guests
                    </span>
                    <span className="font-mono font-semibold text-foreground">
                      {formatBdt(estimatedTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2 font-semibold text-primary">
                    <span>Total Payable After Completion</span>
                    <span className="font-mono text-lg">
                      {formatBdt(estimatedTotal)}
                    </span>
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={bookingMutation.isPending}
                >
                  {bookingMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Submitting Request...
                    </>
                  ) : isAuthenticated ? (
                    "Submit Booking Request"
                  ) : (
                    "Sign In to Request Booking"
                  )}
                </Button>
              </form>

              <div className="space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
                <p className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                  No advance payment required — pay full amount after service
                  completion.
                </p>
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                  Server validates price &amp; locks menu snapshot upon booking.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
