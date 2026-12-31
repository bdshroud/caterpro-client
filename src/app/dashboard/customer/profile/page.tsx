"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Loader2, Save } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { ImageUploadField } from "@/components/shared/ImageUploadField";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/providers/AppProviders";
import { profileUpdateSchema } from "@/schemas";
import { ApiClientError, usersApi } from "@/services/api";

type ProfileInput = z.input<typeof profileUpdateSchema>;
type ProfileValues = z.infer<typeof profileUpdateSchema>;

export default function CustomerProfilePage() {
  const { user, refreshProfile } = useAuth();

  const {
    register,
    control,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileInput, unknown, ProfileValues>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      name: user?.name || "",
      phone: user?.phone || "",
      image: user?.image || "",
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        name: user.name || "",
        phone: user.phone || "",
        image: user.image || "",
      });
    }
  }, [user, reset]);

  const mutation = useMutation({
    mutationFn: (values: ProfileValues) =>
      usersApi.updateMe({
        name: values.name,
        phone: values.phone || "",
        image: values.image || null,
      }),
    onSuccess: async () => {
      await refreshProfile();
      toast.success("Profile updated successfully");
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError ? err.message : "Failed to update profile"
      );
    },
  });

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-primary">
          Profile Settings
        </h2>
        <p className="text-sm text-muted-foreground">
          Keep your name, contact number, and profile photo up to date for
          catering partners.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl text-primary">
            Personal Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSubmit((vals) => mutation.mutate(vals))}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label>Email Address</Label>
              <Input value={user?.email || ""} disabled />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-name">Full Name</Label>
              <Input id="p-name" {...register("name")} />
              {errors.name ? (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-phone">Contact Number</Label>
              <Input
                id="p-phone"
                placeholder="+8801711000000"
                {...register("phone")}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Profile Image</Label>
              <Controller
                control={control}
                name="image"
                render={({ field }) => (
                  <ImageUploadField
                    value={field.value || ""}
                    onChange={field.onChange}
                    folder="profiles"
                  />
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-notes">Notes</Label>
              <textarea
                id="p-notes"
                rows={3}
                {...register("notes")}
              />
              {errors.notes ? (
                <p className="text-xs text-destructive">{errors.notes.message}</p>
              ) : null}
            </div>

            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
