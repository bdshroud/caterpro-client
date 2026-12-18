"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AppProviders";
import { ApiClientError, usersApi } from "@/services/api";

export function WishlistButton({
  packageId,
  className,
}: {
  packageId: string;
  className?: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, refreshProfile } = useAuth();

  const isSaved = Boolean(user?.wishlist?.includes(packageId));

  const mutation = useMutation({
    mutationFn: () => usersApi.toggleWishlist(packageId),
    onSuccess: async (res) => {
      await refreshProfile();
      void queryClient.invalidateQueries({ queryKey: ["customer-wishlist"] });
      toast.success(
        res.data.saved ? "Saved to your wishlist" : "Removed from wishlist"
      );
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError ? err.message : "Could not update wishlist"
      );
    },
  });

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.info("Sign in to save catering packages to your wishlist");
      router.push("/login");
      return;
    }
    mutation.mutate();
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={mutation.isPending}
      aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
      title={isSaved ? "Remove from wishlist" : "Save to wishlist"}
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background/95 text-foreground shadow-sm backdrop-blur-sm transition hover:scale-105 cursor-pointer disabled:opacity-50",
        className
      )}
    >
      <Heart
        className={cn(
          "h-4 w-4 transition-colors",
          isSaved ? "fill-accent text-accent" : "text-muted-foreground"
        )}
      />
    </button>
  );
}
