"use client";

import Link from "next/link";
import { Clock, LogOut } from "lucide-react";
import { RouteGuard } from "@/components/shared/RouteGuard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/providers/AppProviders";

function PendingApprovalContent() {
  const { signOut } = useAuth();

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl items-center px-4 py-12">
      <Card className="w-full">
        <CardHeader className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-200">
            <Clock className="h-7 w-7" />
          </div>
          <CardTitle className="mt-4 text-3xl text-primary">
            Manager Approval Pending
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 text-center">
          <p className="text-muted-foreground">
            Your catering manager application is awaiting Administrator
            approval. You can continue using CaterPro as a customer.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild>
              <Link href="/">Return Home</Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => void signOut()}
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

export default function PendingApprovalPage() {
  return (
    <RouteGuard dashboard="pending-manager">
      <PendingApprovalContent />
    </RouteGuard>
  );
}
