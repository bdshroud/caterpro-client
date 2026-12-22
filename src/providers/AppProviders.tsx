"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Toaster, toast } from "sonner";
import {
  authClient,
  clearJwtTokenCache,
  getJwtToken,
} from "@/lib/auth-client";
import { usersApi } from "@/services/api";
import { ThemeProvider, useTheme } from "@/providers/ThemeProvider";
import type { AppUser, ManagerProfile } from "@/types";

interface AuthContextValue {
  user: AppUser | null;
  managerProfile: ManagerProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function AuthStateProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionUser = session?.user ?? null;

  const profileQuery = useQuery({
    queryKey: ["auth-profile", sessionUser?.id ?? "guest"],
    queryFn: async () => {
      const token = await getJwtToken(false);
      if (!token) return null;
      const res = await usersApi.getMe();
      return res.data;
    },
    enabled: !sessionPending && Boolean(sessionUser),
    retry: false,
  });

  const refreshProfile = useCallback(async () => {
    await profileQuery.refetch();
  }, [profileQuery]);

  const handleSignOut = useCallback(async () => {
    try {
      await authClient.signOut();
      clearJwtTokenCache();
      queryClient.removeQueries({ queryKey: ["auth-profile"] });
      toast.success("Signed out successfully");
    } catch {
      toast.error("Could not sign out cleanly. Please try again.");
    }
  }, [queryClient]);

  const fallbackUser: AppUser | null = useMemo(() => {
    if (!sessionUser) return null;
    if (profileQuery.data?.user) return profileQuery.data.user;
    return null;
  }, [sessionUser, profileQuery.data]);

  const value = useMemo<AuthContextValue>(() => {
    const isLoading =
      sessionPending || (Boolean(sessionUser) && profileQuery.isLoading);
    return {
      user: fallbackUser,
      managerProfile: profileQuery.data?.managerProfile ?? null,
      isLoading,
      isAuthenticated: Boolean(fallbackUser),
      refreshProfile,
      signOut: handleSignOut,
    };
  }, [
    sessionPending,
    sessionUser,
    profileQuery.isLoading,
    profileQuery.data?.managerProfile,
    fallbackUser,
    refreshProfile,
    handleSignOut,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AppProviders");
  }
  return ctx;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthStateProvider>
          {children}
          <ThemedToaster />
        </AuthStateProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      position="top-right"
      richColors
      closeButton
      theme={resolvedTheme}
      toastOptions={{
        className: "font-sans",
      }}
    />
  );
}
