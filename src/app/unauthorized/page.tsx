import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/shared/Navbar";
import { Footer } from "@/components/shared/Footer";

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-destructive dark:bg-red-950/40">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <p className="mt-6 font-mono text-sm font-semibold uppercase tracking-widest text-destructive">
          403 — Access Restricted
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold text-foreground sm:text-5xl">
          Authorization Required
        </h1>
        <p className="mt-3 max-w-lg text-muted-foreground">
          You do not have permission to view this dashboard or resource. If you
          recently applied as a Catering Manager, please wait for Administrator
          approval before accessing the Manager Dashboard.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/">Return Home</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard/customer">Customer Dashboard</Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
}
