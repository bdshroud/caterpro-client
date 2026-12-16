"use client";

import {
  CalendarCheck,
  ChefHat,
  CreditCard,
  FolderTree,
  LayoutDashboard,
  Package,
  Users,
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
    href: "/dashboard/admin/bookings",
    label: "Manage Bookings",
    icon: CalendarCheck,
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
    <RouteGuard allowedRoles={["admin"]}>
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
