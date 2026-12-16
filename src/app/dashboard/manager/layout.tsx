"use client";

import {
  CalendarClock,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Package,
  Store,
} from "lucide-react";
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/components/dashboard/DashboardShell";
import { RouteGuard } from "@/components/shared/RouteGuard";

const MANAGER_NAV: DashboardNavItem[] = [
  {
    href: "/dashboard/manager",
    label: "Overview",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/dashboard/manager/packages",
    label: "Manage Packages",
    icon: Package,
  },
  {
    href: "/dashboard/manager/bookings",
    label: "Booking Requests",
    icon: ClipboardList,
  },
  {
    href: "/dashboard/manager/events",
    label: "Manage Events",
    icon: CalendarClock,
  },
  {
    href: "/dashboard/manager/payments",
    label: "Payments & Revenue",
    icon: CreditCard,
  },
  {
    href: "/dashboard/manager/profile",
    label: "Business Profile",
    icon: Store,
  },
];

export default function ManagerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RouteGuard allowedRoles={["manager"]} requireApprovedManager={true}>
      <DashboardShell
        title="Manager Studio"
        subtitle="Curate catering menus, execute events, and track verified settlements"
        navItems={MANAGER_NAV}
      >
        {children}
      </DashboardShell>
    </RouteGuard>
  );
}
