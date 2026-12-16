"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { PackageCard } from "@/components/packages/PackageCard";
import {
  EmptyState,
  ErrorState,
  PackageGridSkeleton,
} from "@/components/shared/StateFeedback";
import { Input } from "@/components/ui/input";
import { packagesApi } from "@/services/api";

export default function CustomerExplorePackagesPage() {
  const [search, setSearch] = useState("");

  const query = useQuery({
    queryKey: ["customer-explore-packages", search],
    queryFn: () =>
      packagesApi.list({
        search: search.trim() || undefined,
        limit: 12,
      }),
  });

  const packages = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-3xl font-bold text-primary">
            Explore Catering Packages
          </h2>
          <p className="text-sm text-muted-foreground">
            Choose a curated package to calculate your total and submit a booking
            request.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search packages..."
            className="pl-9"
          />
        </div>
      </div>

      {query.isLoading ? (
        <PackageGridSkeleton count={6} />
      ) : query.isError ? (
        <ErrorState
          message={query.error.message}
          onRetry={() => void query.refetch()}
        />
      ) : packages.length === 0 ? (
        <EmptyState
          title="No Packages Found"
          description="No published packages matched your search."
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
