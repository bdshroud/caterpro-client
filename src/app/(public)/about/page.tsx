import Link from "next/link";
import { Award, CheckCircle2, ShieldCheck, UtensilsCrossed } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 space-y-16">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
        <div className="space-y-5 lg:col-span-6">
          <Badge variant="accent">Our Culinary Standard</Badge>
          <h1 className="font-display text-4xl font-bold text-primary sm:text-5xl">
            Elevating Catering Accountability Across Bangladesh.
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            CaterPro was built to solve the biggest anxieties in event dining:
            opaque pricing, last-minute menu compromises, and risky upfront
            transfers. We connect discerning event hosts directly with vetted
            catering kitchens under fixed per-guest rates and a strict
            pay-after-completion model.
          </p>
          <div className="flex gap-3 pt-2">
            <Button asChild>
              <Link href="/packages">Explore Verified Menus</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/contact">Talk to Concierge</Link>
            </Button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl border border-border shadow-lg aspect-[4/3]">
            <img
              src="/images/catering/royal-wedding.jpg"
              alt="Authentic Bangladeshi Kacchi feast prepared by CaterPro partners"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {[
          {
            icon: ShieldCheck,
            title: "Pay After Completion",
            body: "Customers never pay before the event is served and marked Completed. Payments flow exclusively through verified SSLCommerz checkout.",
          },
          {
            icon: UtensilsCrossed,
            title: "Snapshot Integrity",
            body: "When a booking is created, every dish and per-person price is snapshotted so later catalog edits never alter existing agreements.",
          },
          {
            icon: Award,
            title: "Admin-Approved Kitchens",
            body: "Every Catering Manager profile is reviewed and activated by platform administrators before a single package appears publicly.",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} className="p-6">
              <Icon className="h-6 w-6 text-accent" />
              <h2 className="mt-4 font-display text-2xl font-semibold text-primary">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.body}
              </p>
            </Card>
          );
        })}
      </div>

      <Card className="bg-secondary/60 p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2 max-w-2xl">
            <h2 className="font-display text-3xl font-bold text-primary">
              Ready to Host or Partner?
            </h2>
            <p className="text-sm text-muted-foreground">
              Browse curated wedding and corporate packages today, or apply to
              list your catering brand on CaterPro.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/register">
                <CheckCircle2 className="h-4 w-4" />
                Get Started
              </Link>
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
