"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { PackageCard } from "@/components/packages/PackageCard";
import {
  EmptyState,
  ErrorState,
  PackageGridSkeleton,
} from "@/components/shared/StateFeedback";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { categoriesApi, packagesApi } from "@/services/api";

function PackagesDiscoveryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [searchInput, setSearchInput] = useState(
    searchParams.get("search") || ""
  );
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState(
    searchParams.get("category") || "all"
  );
  const [minPrice, setMinPrice] = useState(
    searchParams.get("minPrice") || ""
  );
  const [maxPrice, setMaxPrice] = useState(
    searchParams.get("maxPrice") || ""
  );
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [page, setPage] = useState(
    Math.max(1, Number(searchParams.get("page") || 1))
  );

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (category && category !== "all") params.set("category", category);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (sort && sort !== "newest") params.set("sort", sort);
    if (page > 1) params.set("page", String(page));

    const qs = params.toString();
    router.replace(qs ? `/packages?${qs}` : "/packages", { scroll: false });
  }, [search, category, minPrice, maxPrice, sort, page, router]);

  const categoriesQuery = useQuery({
    queryKey: ["categories", "public"],
    queryFn: () => categoriesApi.list(false),
  });

  const packagesQuery = useQuery({
    queryKey: [
      "packages",
      "discovery",
      { search, category, minPrice, maxPrice, sort, page },
    ],
    queryFn: () =>
      packagesApi.list({
        search: search || undefined,
        category: category !== "all" ? category : undefined,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        sort,
        page,
        limit: 9,
      }),
  });

  function clearAllFilters() {
    setSearchInput("");
    setSearch("");
    setCategory("all");
    setMinPrice("");
    setMaxPrice("");
    setSort("newest");
    setPage(1);
  }

  const packages = packagesQuery.data?.data ?? [];
  const meta = packagesQuery.data?.meta;
  const categories = categoriesQuery.data?.data ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
          Curated Catering Catalog
        </p>
        <h1 className="mt-1.5 font-display text-4xl font-bold text-primary sm:text-5xl">
          Discover Catering Packages
        </h1>
        <p className="mt-2.5 text-muted-foreground">
          Filter by cuisine category, per-person BDT budget, and price sorting
          — queried live from our verified database.
        </p>
      </div>

      {/* Filter Bar */}
      <Card className="mt-8 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-primary mb-4">
          <SlidersHorizontal className="h-4 w-4" />
          <span>Search &amp; Filter Packages</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2 space-y-1.5">
            <Label htmlFor="pkg-search">Package Name or Keyword</Label>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                id="pkg-search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="e.g. Kacchi, Corporate, Mezban..."
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select
              value={category}
              onValueChange={(val) => {
                setCategory(val);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by category">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c._id} value={c.slug}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="min-price">Min Price (BDT)</Label>
            <Input
              id="min-price"
              type="number"
              min={0}
              placeholder="e.g. 300"
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="max-price">Max Price (BDT)</Label>
            <Input
              id="max-price"
              type="number"
              min={0}
              placeholder="e.g. 1200"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Sort By</Label>
            <Select
              value={sort}
              onValueChange={(val) => {
                setSort(val);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Sort packages">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Featured &amp; Newest</SelectItem>
                <SelectItem value="price_asc">Price: Low to High</SelectItem>
                <SelectItem value="price_desc">Price: High to Low</SelectItem>
                <SelectItem value="rating">Top Rated</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-sm">
          <p className="text-muted-foreground">
            {meta ? (
              <>
                Showing{" "}
                <span className="font-semibold text-foreground">
                  {packages.length}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-foreground">
                  {meta.total}
                </span>{" "}
                catering packages
              </>
            ) : (
              "Loading results..."
            )}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearAllFilters}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear Filters
          </Button>
        </div>
      </Card>

      {/* Results Grid */}
      <div className="mt-8">
        {packagesQuery.isLoading ? (
          <PackageGridSkeleton count={6} />
        ) : packagesQuery.isError ? (
          <ErrorState
            message={packagesQuery.error.message}
            onRetry={() => void packagesQuery.refetch()}
          />
        ) : packages.length === 0 ? (
          <EmptyState
            title="No Matching Packages Found"
            description="Try clearing or broadening your price range, keyword, or category filter."
            action={
              <Button onClick={clearAllFilters}>Reset All Filters</Button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg) => (
                <PackageCard key={pkg._id} pkg={pkg} />
              ))}
            </div>

            {meta && meta.totalPages > 1 ? (
              <div className="mt-10 flex items-center justify-center gap-3">
                <Button
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="text-sm font-medium text-muted-foreground">
                  Page {meta.page} of {meta.totalPages}
                </span>
                <Button
                  variant="outline"
                  disabled={page >= meta.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(meta.totalPages, p + 1))
                  }
                >
                  Next
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

export default function PackagesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <PackageGridSkeleton count={6} />
        </div>
      }
    >
      <PackagesDiscoveryContent />
    </Suspense>
  );
}
