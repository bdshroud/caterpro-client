"use client";

import {
  CalendarCheck,
  ChefHat,
  CreditCard,
  FolderTree,
  LayoutDashboard,
  Package,
  UserRound,
  Users,
  XCircle,
} from "lucide-react";
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/components/dashboard/DashboardShell";
import { RouteGuard } from "@/components/shared/RouteGuard";

const ADMIN_NAV: DashboardNavItem[] = [
  {
    href: "/dashboard/admin",
    label: "Overview",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/dashboard/admin/profile",
    label: "Profile Settings",
    icon: UserRound,
  },
  {
    href: "/dashboard/admin/managers",
    label: "Manage Managers",
    icon: ChefHat,
  },
  {
    href: "/dashboard/admin/customers",
    label: "Manage Customers",
    icon: Users,
  },
  {
    href: "/dashboard/admin/packages",
    label: "Manage Packages",
    icon: Package,
  },
  {
    href: "/dashboard/admin/categories",
    label: "Manage Categories",
    icon: FolderTree,
  },
  {
    href: "/dashboard/admin/booking-management/all",
    label: "All Booking Requests",
    icon: CalendarCheck,
    sectionLabel: "Booking Management",
  },
  {
    href: "/dashboard/admin/booking-management/pending",
    label: "Pending Bookings",
    icon: CalendarCheck,
  },
  {
    href: "/dashboard/admin/booking-management/approved",
    label: "Approved Bookings",
    icon: CalendarCheck,
  },
  {
    href: "/dashboard/admin/booking-management/rejected",
    label: "Rejected Bookings",
    icon: XCircle,
  },
  {
    href: "/dashboard/admin/booking-management/cancelled",
    label: "Cancelled Bookings",
    icon: XCircle,
  },
  {
    href: "/dashboard/admin/transactions",
    label: "Transactions",
    icon: CreditCard,
  },
];

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RouteGuard dashboard="admin">
      <DashboardShell
        title="Admin Command"
        subtitle="Authorize managers, govern catalog, and audit platform settlements"
        navItems={ADMIN_NAV}
      >
        {children}
      </DashboardShell>
    </RouteGuard>
  );
}
