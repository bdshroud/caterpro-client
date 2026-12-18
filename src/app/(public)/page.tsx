"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Award,
  CalendarCheck,
  CheckCircle2,
  ChefHat,
  CreditCard,
  ShieldCheck,
  Sparkles,
  Star,
  UtensilsCrossed,
} from "lucide-react";
import { motion } from "motion/react";
import { PackageCard } from "@/components/packages/PackageCard";
import {
  EmptyState,
  ErrorState,
  PackageGridSkeleton,
} from "@/components/shared/StateFeedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, getSafeImageSrc } from "@/lib/utils";
import { categoriesApi, packagesApi, reviewsApi } from "@/services/api";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Select a Curated Package",
    description:
      "Compare transparent per-guest pricing, authentic menus, and minimum guest thresholds from vetted Bangladeshi caterers.",
    icon: UtensilsCrossed,
  },
  {
    step: "02",
    title: "Submit Event Details",
    description:
      "Lock in your event date, venue, and guest count. Total amount is calculated strictly from the published per-person rate.",
    icon: CalendarCheck,
  },
  {
    step: "03",
    title: "Live Kitchen Execution",
    description:
      "Once confirmed by the catering manager, track every milestone from Preparation to In Progress and Completed.",
    icon: ChefHat,
  },
  {
    step: "04",
    title: "Pay After Completion",
    description:
      "Zero advance risk. Complete full verified payment via SSLCommerz only after your event finishes, then rate the caterer.",
    icon: CreditCard,
  },
];

const WHY_CHOOSE = [
  {
    title: "Pay-After-Service Protection",
    description:
      "We never ask for advance deposits. Payment opens strictly once your catering service is delivered and marked Completed.",
    icon: ShieldCheck,
  },
  {
    title: "Fixed Transparent BDT Pricing",
    description:
      "No hidden haggling or last-minute surcharges. Your booking snapshot locks menu items and price per person permanently.",
    icon: CheckCircle2,
  },
  {
    title: "Admin-Verified Kitchens",
    description:
      "Every catering manager undergoes manual review and active quality monitoring before publishing menus to CaterPro.",
    icon: Award,
  },
  {
    title: "AI Menu Concierge",
    description:
      "Describe your guest count and budget in BDT to get instant recommendations grounded in real database packages.",
    icon: Sparkles,
  },
];

export default function HomePage() {
  const featuredQuery = useQuery({
    queryKey: ["packages", "featured"],
    queryFn: () => packagesApi.list({ featured: true, limit: 6 }),
  });

  const fallbackQuery = useQuery({
    queryKey: ["packages", "latest-home"],
    queryFn: () => packagesApi.list({ limit: 6 }),
    enabled:
      featuredQuery.isSuccess && (featuredQuery.data?.data?.length ?? 0) === 0,
  });

  const categoriesQuery = useQuery({
    queryKey: ["categories", "public"],
    queryFn: () => categoriesApi.list(false),
  });

  const reviewsQuery = useQuery({
    queryKey: ["reviews", "public"],
    queryFn: () => reviewsApi.getPublic(),
  });

  const featuredPackages =
    (featuredQuery.data?.data?.length ?? 0) > 0
      ? featuredQuery.data!.data
      : fallbackQuery.data?.data ?? [];

  const categories = categoriesQuery.data?.data ?? [];
  const reviews = reviewsQuery.data?.data ?? [];

  return (
    <div className="flex flex-col">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden border-b border-border bg-secondary/45">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-6 lg:col-span-6"
          >
            <Badge variant="accent" className="px-3 py-1 text-xs">
              Bangladesh&apos;s Verified Catering Marketplace
            </Badge>
            <h1 className="font-display text-4xl font-bold leading-[1.08] text-primary sm:text-5xl lg:text-6xl">
              Editorial Banquets &amp; Effortless Event Dining.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Book heritage wedding Kacchi spreads, executive corporate buffets,
              and celebratory feasts with transparent per-guest BDT pricing—and
              pay only after your event is successfully completed.
            </p>
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Button size="lg" asChild>
                <Link href="/packages">
                  Explore Catering Services
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/dashboard/customer/partner">
                  Become a Catering Partner
                </Link>
              </Button>
            </div>
            <div className="grid grid-cols-3 gap-4 border-t border-border pt-6 text-sm">
              <div>
                <p className="font-mono text-xl font-bold text-primary">100%</p>
                <p className="text-xs text-muted-foreground">
                  Pay-After-Service
                </p>
              </div>
              <div>
                <p className="font-mono text-xl font-bold text-primary">BDT</p>
                <p className="text-xs text-muted-foreground">
                  Fixed Per-Guest Rates
                </p>
              </div>
              <div>
                <p className="font-mono text-xl font-bold text-primary">AI</p>
                <p className="text-xs text-muted-foreground">
                  Menu &amp; Budget Match
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="relative lg:col-span-6"
          >
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-border shadow-xl">
              <img
                src="/images/catering/hero-banquet.jpg"
                alt="Curated CaterPro formal banquet dining spread"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/20 bg-card/95 p-4 backdrop-blur-md shadow-lg">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                      Protected Booking Standard
                    </p>
                    <p className="mt-0.5 font-display text-xl font-semibold text-foreground">
                      Price &amp; Menu Snapshot Locked on Booking
                    </p>
                  </div>
                  <Badge variant="success" className="shrink-0">
                    SSLCommerz Verified
                  </Badge>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Featured Catering Packages */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              Curated Selection
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold text-primary sm:text-4xl">
              Featured Catering Packages
            </h2>
          </div>
          <Button variant="outline" asChild>
            <Link href="/packages">
              View All Packages
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-8">
          {featuredQuery.isLoading || fallbackQuery.isLoading ? (
            <PackageGridSkeleton count={3} />
          ) : featuredQuery.isError ? (
            <ErrorState
              message="Could not load featured catering packages right now."
              onRetry={() => void featuredQuery.refetch()}
            />
          ) : featuredPackages.length === 0 ? (
            <EmptyState
              title="Packages Are Being Curated"
              description="Approved catering managers haven't published featured packages yet. Check the full catalog or explore partner onboarding."
              action={
                <Button asChild>
                  <Link href="/packages">Browse Catalog</Link>
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredPackages.map((pkg) => (
                <PackageCard key={pkg._id} pkg={pkg} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. Popular Catering Categories */}
      <section className="border-y border-border bg-secondary/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              Every Occasion
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold text-primary sm:text-4xl">
              Popular Catering Categories
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {categoriesQuery.isLoading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-56 w-full rounded-2xl" />
                ))
              : categories.map((cat) => (
                  <Link
                    key={cat._id}
                    href={`/packages?category=${encodeURIComponent(cat.slug)}`}
                    className="group relative flex h-56 flex-col justify-end overflow-hidden rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-1 hover:shadow-lg"
                  >
                    <img
                      src={getSafeImageSrc(cat.image)}
                      alt={cat.name}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
                    <div className="relative z-10 text-white">
                      <span className="text-[11px] font-medium uppercase tracking-wider text-amber-200">
                        {cat.packageCount ?? 0} packages
                      </span>
                      <h3 className="mt-1 font-display text-xl font-semibold">
                        {cat.name}
                      </h3>
                    </div>
                  </Link>
                ))}
          </div>
        </div>
      </section>

      {/* 4. How CaterPro Works */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            Simple &amp; Transparent
          </p>
          <h2 className="mt-1.5 font-display text-3xl font-bold text-primary sm:text-4xl">
            How CaterPro Works
          </h2>
          <p className="mt-3 text-muted-foreground">
            Designed around accountability from inquiry to post-event settlement.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} className="p-6 flex flex-col">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-2xl font-bold text-border">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-2xl font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 5. Why Choose CaterPro */}
      <section className="border-y border-border bg-primary text-primary-foreground py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
                Why CaterPro
              </p>
              <h2 className="font-display text-3xl font-bold sm:text-4xl">
                Built for Hosts Who Expect Zero Surprises.
              </h2>
              <p className="text-sm leading-relaxed text-primary-foreground/80">
                Every booking snapshots menu courses and unit pricing directly
                from our verified database, tracks live kitchen progress, and
                settles through SSLCommerz only when your event is complete.
              </p>
              <Button variant="accent" asChild className="mt-2">
                <Link href="/about">Read Our Standards</Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {WHY_CHOOSE.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-2xl border border-white/15 bg-white/5 p-5"
                  >
                    <Icon className="h-6 w-6 text-accent" />
                    <h3 className="mt-3 font-display text-xl font-semibold">
                      {feature.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-primary-foreground/75">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Customer Testimonials */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            Verified Event Reviews
          </p>
          <h2 className="mt-1.5 font-display text-3xl font-bold text-primary sm:text-4xl">
            Trusted by Event Hosts
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {reviews.length > 0 ? (
            reviews.slice(0, 3).map((review) => {
              const customer =
                typeof review.customer === "object" ? review.customer : null;
              const pkg =
                typeof review.package === "object" ? review.package : null;
              return (
                <Card key={review._id} className="flex flex-col p-6">
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-amber-500" />
                    ))}
                  </div>
                  <p className="mt-4 flex-1 text-sm leading-relaxed text-foreground">
                    &ldquo;{review.reviewText}&rdquo;
                  </p>
                  <div className="mt-5 border-t border-border pt-4 text-xs">
                    <p className="font-semibold text-foreground">
                      {customer?.name || "Verified Customer"}
                    </p>
                    <p className="text-muted-foreground">
                      {pkg?.packageName || "Catering Event"} •{" "}
                      {formatDate(review.createdAt)}
                    </p>
                  </div>
                </Card>
              );
            })
          ) : (
            [
              {
                name: "Nadia & Farhan",
                event: "Walima Reception • 300 Guests",
                quote:
                  "Knowing our Kacchi menu and per-plate price were locked upfront—and paying only after the last guest was served—gave our family total peace of mind.",
              },
              {
                name: "Mahmudul Hasan",
                event: "Annual Summit • Gulshan",
                quote:
                  "Tracking our executive buffet from Preparation to In Progress right inside the dashboard kept our logistics team completely aligned.",
              },
              {
                name: "Sadia Islam",
                event: "Milestone Dinner • Banani",
                quote:
                  "CaterPro Assistant helped us pick the exact package within our 40,000 BDT budget in seconds without endless phone calls.",
              },
            ].map((item) => (
              <Card key={item.name} className="flex flex-col p-6">
                <div className="flex items-center gap-1 text-amber-500">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-amber-500" />
                  ))}
                </div>
                <p className="mt-4 flex-1 text-sm leading-relaxed text-foreground">
                  &ldquo;{item.quote}&rdquo;
                </p>
                <div className="mt-5 border-t border-border pt-4 text-xs">
                  <p className="font-semibold text-foreground">{item.name}</p>
                  <p className="text-muted-foreground">{item.event}</p>
                </div>
              </Card>
            ))
          )}
        </div>
      </section>

      {/* 7. Become a Catering Partner CTA & 8. Contact CTA */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="overflow-hidden border-primary/20 bg-secondary/70 p-8">
            <Badge variant="default">For Culinary Teams</Badge>
            <h3 className="mt-4 font-display text-3xl font-bold text-primary">
              Become a CaterPro Partner
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
              Showcase your signature wedding, Mezban, and corporate packages to
              verified hosts. Register an account and submit your partner
              application for admin approval.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/dashboard/customer/partner">
                  Apply as Catering Manager
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </Card>

          <Card className="overflow-hidden border-border bg-card p-8">
            <Badge variant="accent">Dedicated Concierge</Badge>
            <h3 className="mt-4 font-display text-3xl font-bold text-foreground">
              Planning a Large Event?
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
              Have questions about multi-day receptions, dietary accommodations,
              or SSLCommerz settlement? Reach our Dhaka concierge team directly.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="outline" asChild>
                <Link href="/contact">
                  Contact Us
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="ghost" asChild>
                <Link href="/packages">Explore Menus</Link>
              </Button>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
