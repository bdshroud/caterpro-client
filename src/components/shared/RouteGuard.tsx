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
  const { user, managerProfile, isLoading, isAuthenticated } = useAuth();
  const currentKind = getDashboardKindFromPath(pathname);

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated || !user) {
      router.replace("/login");
      return;
    }

    const authorizedKind = getDashboardKind(user, managerProfile);
    if (authorizedKind !== dashboard || currentKind !== dashboard) {
      router.replace(getDashboardPath(authorizedKind));
    }
  }, [
    isLoading,
    isAuthenticated,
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
    !isAuthenticated ||
    !user ||
    getDashboardKind(user, managerProfile) !== dashboard ||
    currentKind !== dashboard
  ) {
    return null;
  }

  return <>{children}</>;
}
