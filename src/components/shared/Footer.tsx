"use client";

import { useState } from "react";
import Link from "next/link";
import { ChefHat, Mail, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Footer() {
  const [email, setEmail] = useState("");

  function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }
    toast.info("Opening your email app to complete subscription");
    window.location.assign(
      `mailto:concierge@caterpro.bd?subject=${encodeURIComponent(
        "CaterPro Seasonal Menu Subscription"
      )}&body=${encodeURIComponent(
        `Please subscribe ${email} to CaterPro seasonal menu updates.`
      )}`
    );
    setEmail("");
  }

  return (
    <footer className="mt-auto border-t border-border bg-primary text-primary-foreground">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white">
                <ChefHat className="h-5 w-5" />
              </span>
              <span className="font-display text-2xl font-bold tracking-tight">
                CaterPro
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-primary-foreground/80">
              Bangladesh&apos;s curated catering and banquet platform connecting
              event hosts with verified kitchens under transparent per-guest
              pricing and pay-after-completion protection.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-primary-foreground/85">
              <a
                href="https://x.com"
                target="_blank"
                rel="noreferrer"
                aria-label="CaterPro on X"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 hover:bg-white/10 transition"
              >
                <svg
                  className="h-3.5 w-3.5 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
                <span>X</span>
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-white/15 px-3 py-1.5 hover:bg-white/10 transition"
              >
                Facebook
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-white/15 px-3 py-1.5 hover:bg-white/10 transition"
              >
                Instagram
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-white/15 px-3 py-1.5 hover:bg-white/10 transition"
              >
                LinkedIn
              </a>
            </div>
          </div>

          <div>
            <h4 className="font-display text-lg font-semibold">Quick Links</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-primary-foreground/80">
              <li>
                <Link href="/packages" className="hover:text-white transition">
                  Explore Catering Packages
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition">
                  About CaterPro
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition">
                  Contact Concierge
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-white transition">
                  Create Customer Account
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/customer"
                  className="hover:text-white transition"
                >
                  Partner as a Caterer
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-lg font-semibold">Contact</h4>
            <ul className="mt-4 space-y-3 text-sm text-primary-foreground/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span>Level 6, Gulshan Avenue, Dhaka 1212, Bangladesh</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-accent" />
                <span>+880 1711-000-450</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-accent" />
                <span>concierge@caterpro.bd</span>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-lg font-semibold">
              Seasonal Menu Dispatch
            </h4>
            <p className="mt-4 text-sm text-primary-foreground/80">
              Receive curated festive banquet packages and corporate dining
              guides.
            </p>
            <form onSubmit={handleSubscribe} className="mt-4 flex gap-2">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="Newsletter email"
                className="border-white/20 bg-white/10 text-white placeholder:text-white/60"
              />
              <Button type="submit" variant="accent" className="shrink-0">
                Join
              </Button>
            </form>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-primary-foreground/70 sm:flex-row">
          <p>© {new Date().getFullYear()} CaterPro Culinary Services. All rights reserved.</p>
          <p>Pay-After-Service Verified with SSLCommerz</p>
        </div>
      </div>
    </footer>
  );
}
