"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { DashboardSkeleton } from "@/components/shared/StateFeedback";
import { useAuth } from "@/providers/AppProviders";
import type { UserRole } from "@/types";

interface RouteGuardProps {
  allowedRoles: UserRole[];
  requireApprovedManager?: boolean;
  children: React.ReactNode;
}

export function RouteGuard({
  allowedRoles,
  requireApprovedManager = false,
  children,
}: RouteGuardProps) {
  const router = useRouter();
  const { user, managerProfile, isLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated || !user) {
      router.replace("/login");
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      router.replace("/unauthorized");
      return;
    }

    if (
      requireApprovedManager &&
      user.role === "manager" &&
      (!managerProfile ||
        managerProfile.approvalStatus !== "Approved" ||
        !managerProfile.activeStatus)
    ) {
      router.replace("/unauthorized");
    }
  }, [
    isLoading,
    isAuthenticated,
    user,
    managerProfile,
    allowedRoles,
    requireApprovedManager,
    router,
  ]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <DashboardSkeleton />
      </div>
    );
  }

  if (!isAuthenticated || !user || !allowedRoles.includes(user.role)) {
    return null;
  }

  if (
    requireApprovedManager &&
    user.role === "manager" &&
    (!managerProfile ||
      managerProfile.approvalStatus !== "Approved" ||
      !managerProfile.activeStatus)
  ) {
    return null;
  }

  return <>{children}</>;
}
