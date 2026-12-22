"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, UserPlus } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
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
import { authClient, clearJwtTokenCache } from "@/lib/auth-client";
import {
  getDashboardKind,
  getDashboardPath,
} from "@/lib/dashboard-routing";
import { useAuth } from "@/providers/AppProviders";
import { registerSchema } from "@/schemas";
import { usersApi } from "@/services/api";

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { refreshProfile } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      image: "",
    },
  });

  async function onSubmit(values: RegisterValues) {
    clearJwtTokenCache();
    const { error } = await authClient.signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
      phone: values.phone,
      ...(values.image ? { image: values.image } : {}),
    });

    if (error) {
      toast.error(error.message || "Could not create account");
      return;
    }

    await refreshProfile();
    try {
      const me = await usersApi.getMe();
      toast.success("Welcome to CaterPro! Your customer account is ready.");
      router.replace(
        getDashboardPath(
          getDashboardKind(me.data.user, me.data.managerProfile)
        )
      );
    } catch {
      toast.error(
        "Account created, but authorization could not be loaded. Please sign in."
      );
      router.replace("/login");
    }
  }

  async function handleGoogleSignup() {
    setGoogleLoading(true);
    try {
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${appUrl}/auth/callback`,
      });
      if (error) {
        toast.error(error.message || "Google sign-up is not available");
      }
    } catch {
      toast.error("Google sign-up failed.");
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-lg border-border shadow-md">
      <CardHeader className="space-y-2 text-center">
        <CardTitle className="text-3xl text-primary">
          Create Your CaterPro Account
        </CardTitle>
        <CardDescription>
          Register as a Customer to book curated catering packages. Want to list
          packages? Apply as a partner inside your dashboard after signing up.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={googleLoading || isSubmitting}
          onClick={handleGoogleSignup}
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
          Sign Up with Google
        </Button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-border" />
          <span className="mx-3 shrink text-xs uppercase tracking-wider text-muted-foreground">
            Or register with email
          </span>
          <div className="flex-grow border-t border-border" />
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                placeholder="Ayesha Rahman"
                {...register("name")}
              />
              {errors.name ? (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phone">Contact Number</Label>
              <Input
                id="phone"
                placeholder="+8801711000000"
                {...register("phone")}
              />
              {errors.phone ? (
                <p className="text-xs text-destructive">{errors.phone.message}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="ayesha@example.com"
              {...register("email")}
            />
            {errors.email ? (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password (min 8 characters)</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              {...register("password")}
            />
            {errors.password ? (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="image">Profile Image URL (Optional)</Label>
            <Controller
              control={control}
              name="image"
              render={({ field }) => (
                <Input
                  id="image"
                  placeholder="https://... (or upload later in profile)"
                  value={field.value || ""}
                  onChange={field.onChange}
                />
              )}
            />
            {errors.image ? (
              <p className="text-xs text-destructive">{errors.image.message}</p>
            ) : null}
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating Account...
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                Create Account
              </>
            )}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-primary hover:underline"
          >
            Sign In
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
