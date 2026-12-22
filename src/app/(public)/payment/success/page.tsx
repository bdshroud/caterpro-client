import { Suspense } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

async function SuccessContent({
  searchParams,
}: {
  searchParams: Promise<{ tranId?: string; bookingId?: string }>;
}) {
  const { tranId, bookingId } = await searchParams;

  return (
    <Card className="mx-auto max-w-lg p-8 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200">
        <CheckCircle2 className="h-9 w-9" />
      </div>
      <h1 className="mt-5 font-display text-3xl font-bold text-primary">
        Payment Verified Successfully
      </h1>
      <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
        Your SSLCommerz transaction has been verified on the server and your
        booking is now marked Paid. You may now submit a review for your
        caterer.
      </p>
      {tranId ? (
        <div className="mt-5 rounded-xl border border-border bg-secondary/60 px-4 py-3 text-xs">
          <span className="text-muted-foreground">Transaction Reference: </span>
          <span className="font-mono font-semibold text-foreground">
            {tranId}
          </span>
        </div>
      ) : null}
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {bookingId ? (
          <Button asChild>
            <Link href={`/dashboard/customer/bookings/${bookingId}`}>
              View Booking &amp; Leave Review
            </Link>
          </Button>
        ) : null}
        <Button variant="outline" asChild>
          <Link href="/dashboard/customer/bookings">All My Bookings</Link>
        </Button>
      </div>
    </Card>
  );
}

export default function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ tranId?: string; bookingId?: string }>;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <Suspense fallback={null}>
        <SuccessContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
