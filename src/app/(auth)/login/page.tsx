"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, LogIn } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  authClient,
  clearJwtTokenCache,
  getJwtToken,
} from "@/lib/auth-client";
import {
  getDashboardKind,
  getDashboardPath,
} from "@/lib/dashboard-routing";
import { useAuth } from "@/providers/AppProviders";
import { loginSchema } from "@/schemas";
import { ApiClientError, usersApi } from "@/services/api";

type LoginValues = z.infer<typeof loginSchema>;

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));

async function waitForAuthHydration(): Promise<boolean> {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const session = await authClient.getSession();
    const token = await getJwtToken(attempt > 0);
    if (session.data?.user && token) return true;
    await wait(100);
  }
  return false;
}

async function loadAuthorization() {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const hydrated = await waitForAuthHydration();
    if (!hydrated && attempt === 0) {
      clearJwtTokenCache();
      await wait(250);
      continue;
    }
    try {
      return await usersApi.getMe();
    } catch (error) {
      if (
        attempt === 0 &&
        error instanceof ApiClientError &&
        error.status === 401
      ) {
        clearJwtTokenCache();
        await wait(250);
        continue;
      }
      throw error;
    }
  }
  throw new ApiClientError(
    "Authentication hydration did not complete",
    401,
    "AUTH_HYDRATION_FAILED"
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { refreshProfile } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: LoginValues) {
    clearJwtTokenCache();
    const { error } = await authClient.signIn.email({
      email: values.email,
      password: values.password,
    });

    if (error) {
      toast.error(error.message || "Invalid email or password");
      return;
    }

    try {
      const me = await loadAuthorization();
      await refreshProfile();
      toast.success(`Welcome back, ${me.data.user.name}`);
      router.replace(
        getDashboardPath(
          getDashboardKind(me.data.user, me.data.managerProfile)
        )
      );
    } catch (error) {
      if (process.env.NODE_ENV === "development") {
        console.error("[auth] post-login authorization failed", {
          status: error instanceof ApiClientError ? error.status : null,
          code: error instanceof ApiClientError ? error.code : "UNKNOWN",
        });
      }
      toast.error(
        "Signed in, but account authorization could not be loaded. Please try again."
      );
    }
  }

  async function handleGoogleLogin() {
    setGoogleLoading(true);
    try {
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${appUrl}/auth/callback`,
      });
      if (error) {
        toast.error(error.message || "Google sign-in is not available");
      }
    } catch {
      toast.error("Google sign-in failed. Verify OAuth configuration.");
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md border-border shadow-md">
      <CardHeader className="space-y-2 text-center">
        <CardTitle className="text-3xl text-primary">Sign In to CaterPro</CardTitle>
        <CardDescription>
          Manage your event bookings, catering menus, and verified payments.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={googleLoading || isSubmitting}
          onClick={handleGoogleLogin}
        >
          {googleLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
          )}
          Continue with Google
        </Button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-border" />
          <span className="mx-3 shrink text-xs uppercase tracking-wider text-muted-foreground">
            Or with email
          </span>
          <div className="flex-grow border-t border-border" />
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              {...register("email")}
            />
            {errors.email ? (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
              {...register("password")}
            />
            {errors.password ? (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                Sign In
              </>
            )}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          New to CaterPro?{" "}
          <Link
            href="/register"
            className="font-semibold text-primary hover:underline"
          >
            Create a Customer Account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
