"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { PackageCard } from "@/components/packages/PackageCard";
import {
  EmptyState,
  ErrorState,
  PackageGridSkeleton,
} from "@/components/shared/StateFeedback";
import { Button } from "@/components/ui/button";
import { usersApi } from "@/services/api";

export default function CustomerWishlistPage() {
  const query = useQuery({
    queryKey: ["customer-wishlist"],
    queryFn: () => usersApi.getWishlist(),
  });

  if (query.isLoading) return <PackageGridSkeleton count={3} />;

  if (query.isError) {
    return (
      <ErrorState
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const packages = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-3xl font-bold text-primary">
            Saved Wishlist
          </h2>
          <p className="text-sm text-muted-foreground">
            Compare your favorite catering packages and proceed to book when
            your event date is ready.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/dashboard/customer/packages">Browse More</Link>
        </Button>
      </div>

      {packages.length === 0 ? (
        <EmptyState
          title="Your Wishlist Is Empty"
          description="Tap the heart icon on any catering package card to save it here for quick comparison."
          action={
            <Button asChild>
              <Link href="/dashboard/customer/packages">Explore Packages</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {packages.map((pkg) => (
            <PackageCard key={pkg._id} pkg={pkg} />
          ))}
        </div>
      )}
    </div>
  );
}
