import type { AppUser, ManagerProfile } from "@/types";

export type DashboardKind =
  | "admin"
  | "approved-manager"
  | "pending-manager"
  | "customer";

export function getDashboardKind(
  user: AppUser,
  managerProfile: ManagerProfile | null
): DashboardKind {
  if (user.role === "admin") {
    return "admin";
  }

  if (
    managerProfile?.approvalStatus === "Pending" ||
    (user.role === "manager" &&
      (managerProfile?.approvalStatus !== "Approved" ||
        !managerProfile?.activeStatus))
  ) {
    return "pending-manager";
  }

  if (
    user.role === "manager" &&
    managerProfile?.approvalStatus === "Approved" &&
    managerProfile.activeStatus
  ) {
    return "approved-manager";
  }

  return "customer";
}

export function getDashboardPath(kind: DashboardKind): string {
  switch (kind) {
    case "admin":
      return "/admin/dashboard";
    case "approved-manager":
      return "/manager/dashboard";
    case "pending-manager":
      return "/manager/pending-approval";
    case "customer":
      return "/customer/dashboard";
  }
}

export function getDashboardKindFromPath(pathname: string): DashboardKind | null {
  if (
    pathname === "/admin/dashboard" ||
    pathname === "/dashboard/admin" ||
    pathname.startsWith("/dashboard/admin/")
  ) {
    return "admin";
  }

  if (
    pathname === "/manager/dashboard" ||
    pathname === "/dashboard/manager" ||
    pathname.startsWith("/dashboard/manager/")
  ) {
    return "approved-manager";
  }

  if (pathname === "/manager/pending-approval") {
    return "pending-manager";
  }

  if (
    pathname === "/customer/dashboard" ||
    pathname === "/dashboard/customer" ||
    pathname.startsWith("/dashboard/customer/")
  ) {
    return "customer";
  }

  return null;
}
