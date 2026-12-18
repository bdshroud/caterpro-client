import Link from "next/link";
import { ArrowRight, MapPin, Star, Users } from "lucide-react";
import { WishlistButton } from "@/components/packages/WishlistButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatBdt, getSafeImageSrc } from "@/lib/utils";
import type { CateringPackage } from "@/types";

export function PackageCard({ pkg }: { pkg: CateringPackage }) {
  const categoryName =
    typeof pkg.category === "object" && pkg.category
      ? pkg.category.name
      : "Catering";
  const managerName =
    typeof pkg.managerProfile === "object" && pkg.managerProfile
      ? pkg.managerProfile.businessName
      : "Verified Partner";
  const managerAddress =
    typeof pkg.managerProfile === "object" && pkg.managerProfile
      ? pkg.managerProfile.address
      : "";

  return (
    <Card className="group flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_30px_-10px_rgba(22,56,41,0.16)]">
      <div className="relative h-52 w-full overflow-hidden bg-muted">
        <img
          src={getSafeImageSrc(pkg.packageImages?.[0])}
          alt={pkg.packageName}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <Badge variant="secondary" className="bg-background/95 backdrop-blur-sm">
            {categoryName}
          </Badge>
          {pkg.featuredStatus ? (
            <Badge variant="accent" className="bg-accent text-white">
              Featured
            </Badge>
          ) : null}
        </div>
        <div className="absolute right-3 top-3">
          <WishlistButton packageId={pkg._id} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="font-medium text-primary truncate">{managerName}</span>
          {pkg.reviewCount > 0 ? (
            <span className="flex items-center gap-1 font-medium text-foreground shrink-0">
              <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              {pkg.averageRating.toFixed(1)} ({pkg.reviewCount})
            </span>
          ) : (
            <span className="text-[11px]">New Menu</span>
          )}
        </div>

        <h3 className="mt-2 font-display text-2xl font-semibold leading-snug text-foreground line-clamp-2">
          {pkg.packageName}
        </h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground line-clamp-2">
          {pkg.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1">
            <Users className="h-3.5 w-3.5 text-primary" />
            Min. {pkg.minimumGuests} guests
          </span>
          {managerAddress ? (
            <span className="inline-flex items-center gap-1 truncate max-w-[180px]">
              <MapPin className="h-3.5 w-3.5 text-accent shrink-0" />
              {managerAddress}
            </span>
          ) : null}
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-border pt-4 mt-5">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Per Person
            </p>
            <p className="font-mono text-lg font-bold text-primary">
              {formatBdt(pkg.pricePerPerson)}
            </p>
          </div>
          <Button asChild size="sm">
            <Link href={`/packages/${pkg.slug || pkg._id}`}>
              View Menu
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
