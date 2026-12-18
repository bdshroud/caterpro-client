"use client";

import {
  CalendarCheck,
  Compass,
  Handshake,
  Heart,
  LayoutDashboard,
  User as UserIcon,
} from "lucide-react";
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/components/dashboard/DashboardShell";
import { RouteGuard } from "@/components/shared/RouteGuard";

const CUSTOMER_NAV: DashboardNavItem[] = [
  {
    href: "/dashboard/customer",
    label: "Overview",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/dashboard/customer/packages",
    label: "Explore Packages",
    icon: Compass,
  },
  {
    href: "/dashboard/customer/bookings",
    label: "My Bookings",
    icon: CalendarCheck,
  },
  {
    href: "/dashboard/customer/wishlist",
    label: "Saved Wishlist",
    icon: Heart,
  },
  {
    href: "/dashboard/customer/partner",
    label: "Partner Application",
    icon: Handshake,
  },
  {
    href: "/dashboard/customer/profile",
    label: "My Profile",
    icon: UserIcon,
  },
];

export default function CustomerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RouteGuard allowedRoles={["customer"]}>
      <DashboardShell
        title="Customer Portal"
        subtitle="Track bookings, pay after completion, and manage your profile"
        navItems={CUSTOMER_NAV}
      >
        {children}
      </DashboardShell>
    </RouteGuard>
  );
}
