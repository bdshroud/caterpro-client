"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { DashboardSkeleton } from "@/components/shared/StateFeedback";
import {
  getDashboardKind,
  getDashboardKindFromPath,
  getDashboardPath,
  type DashboardKind,
} from "@/lib/dashboard-routing";
import { useAuth } from "@/providers/AppProviders";

interface RouteGuardProps {
  dashboard: DashboardKind;
  children: React.ReactNode;
}

export function RouteGuard({ dashboard, children }: RouteGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    user,
    managerProfile,
    isLoading,
    isAuthenticated,
    hasSession,
    profileError,
    refreshProfile,
  } = useAuth();
  const currentKind = getDashboardKindFromPath(pathname);

  useEffect(() => {
    if (isLoading) return;

    if (!hasSession) {
      router.replace("/login");
      return;
    }

    if (!isAuthenticated || !user) {
      if (!profileError) {
        router.replace("/login");
      }
      return;
    }

    const authorizedKind = getDashboardKind(user, managerProfile);
    if (authorizedKind !== dashboard || currentKind !== dashboard) {
      router.replace(getDashboardPath(authorizedKind));
    }
  }, [
    isLoading,
    isAuthenticated,
    hasSession,
    profileError,
    user,
    managerProfile,
    dashboard,
    currentKind,
    router,
  ]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <DashboardSkeleton />
      </div>
    );
  }

  if (
    profileError &&
    hasSession
  ) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-border p-6">
          <p className="font-medium">Account authorization could not be loaded.</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Your session is still present. Retry authorization instead of signing in again.
          </p>
          <button
            type="button"
            className="mt-4 text-sm font-medium text-primary"
            onClick={() => void refreshProfile()}
          >
            Retry authorization
          </button>
        </div>
      </div>
    );
  }

  if (
    !isAuthenticated ||
    !user ||
    getDashboardKind(user, managerProfile) !== dashboard ||
    currentKind !== dashboard
  ) {
    return null;
  }

  return <>{children}</>;
}
