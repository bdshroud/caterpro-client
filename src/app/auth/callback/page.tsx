"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { DashboardSkeleton } from "@/components/shared/StateFeedback";
import {
  getDashboardKind,
  getDashboardPath,
} from "@/lib/dashboard-routing";
import { usersApi } from "@/services/api";

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    let active = true;

    void usersApi
      .getMe()
      .then((res) => {
        if (!active) return;
        router.replace(
          getDashboardPath(
            getDashboardKind(res.data.user, res.data.managerProfile)
          )
        );
      })
      .catch(() => {
        if (active) router.replace("/login");
      });

    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <DashboardSkeleton />
    </div>
  );
}
