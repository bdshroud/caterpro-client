import Link from "next/link";
import { XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default async function PaymentFailPage({
  searchParams,
}: {
  searchParams: Promise<{ tranId?: string; reason?: string }>;
}) {
  const { tranId, reason } = await searchParams;

  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <Card className="mx-auto max-w-lg border-red-200 p-8 text-center dark:border-red-900">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-destructive dark:bg-red-950/60">
          <XCircle className="h-9 w-9" />
        </div>
        <h1 className="mt-5 font-display text-3xl font-bold text-foreground">
          Payment Could Not Be Completed
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
          {reason
            ? `Verification detail: ${reason}`
            : "The payment gateway declined or failed to verify this transaction. Your booking has not been marked Paid."}
        </p>
        {tranId ? (
          <div className="mt-5 rounded-xl border border-border bg-secondary/60 px-4 py-3 text-xs">
            <span className="text-muted-foreground">Attempted Ref: </span>
            <span className="font-mono font-semibold text-foreground">
              {tranId}
            </span>
          </div>
        ) : null}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/dashboard/customer/bookings">Retry from Bookings</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">Back to Home</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
