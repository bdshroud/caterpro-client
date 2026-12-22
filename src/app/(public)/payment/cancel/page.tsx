import Link from "next/link";
import { Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default async function PaymentCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ tranId?: string }>;
}) {
  const { tranId } = await searchParams;

  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <Card className="mx-auto max-w-lg p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
          <Ban className="h-9 w-9" />
        </div>
        <h1 className="mt-5 font-display text-3xl font-bold text-foreground">
          Payment Cancelled
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
          You cancelled the checkout session before completion. No charge was
          verified, and you can initiate payment again whenever you are ready.
        </p>
        {tranId ? (
          <div className="mt-5 rounded-xl border border-border bg-secondary/60 px-4 py-3 text-xs">
            <span className="text-muted-foreground">Session Ref: </span>
            <span className="font-mono font-semibold text-foreground">
              {tranId}
            </span>
          </div>
        ) : null}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/dashboard/customer/bookings">Return to My Bookings</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">Home</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
