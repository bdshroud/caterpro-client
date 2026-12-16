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
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/providers/AppProviders";
import { managerProfileUpdateSchema } from "@/schemas";
import { ApiClientError, managersApi } from "@/services/api";

type ManagerProfileValues = z.infer<typeof managerProfileUpdateSchema>;

export default function ManagerProfilePage() {
  const { user, managerProfile, refreshProfile } = useAuth();

  const {
    register,
    control,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<ManagerProfileValues>({
    resolver: zodResolver(managerProfileUpdateSchema),
    defaultValues: {
      businessName: managerProfile?.businessName || "",
      businessDescription: managerProfile?.businessDescription || "",
      contactNumber: managerProfile?.contactNumber || "",
      address: managerProfile?.address || "",
      businessImage: managerProfile?.businessImage || "",
      name: user?.name || "",
      phone: user?.phone || "",
      image: user?.image || "",
    },
  });

  useEffect(() => {
    if (user || managerProfile) {
      reset({
        businessName: managerProfile?.businessName || "",
        businessDescription: managerProfile?.businessDescription || "",
        contactNumber: managerProfile?.contactNumber || "",
        address: managerProfile?.address || "",
        businessImage: managerProfile?.businessImage || "",
        name: user?.name || "",
        phone: user?.phone || "",
        image: user?.image || "",
      });
    }
  }, [user, managerProfile, reset]);

  const mutation = useMutation({
    mutationFn: (values: ManagerProfileValues) => managersApi.updateMe(values),
    onSuccess: async () => {
      await refreshProfile();
      toast.success("Business & personal profile updated");
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Failed to update manager profile"
      );
    },
  });

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-primary">
          Business &amp; Personal Profile
        </h2>
        <p className="text-sm text-muted-foreground">
          Your business identity is showcased alongside every package you
          publish.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl text-primary">
            Catering Business Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSubmit((vals) => mutation.mutate(vals))}
            className="space-y-5"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="m-bname">Business Name</Label>
                <Input id="m-bname" {...register("businessName")} />
                {errors.businessName ? (
                  <p className="text-xs text-destructive">
                    {errors.businessName.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-bphone">Business Contact Number</Label>
                <Input id="m-bphone" {...register("contactNumber")} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="m-addr">Business Address</Label>
              <Input id="m-addr" {...register("address")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="m-desc">Business Description</Label>
              <Textarea id="m-desc" {...register("businessDescription")} />
              {errors.businessDescription ? (
                <p className="text-xs text-destructive">
                  {errors.businessDescription.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label>Business Image</Label>
              <Controller
                control={control}
                name="businessImage"
                render={({ field }) => (
                  <ImageUploadField
                    value={field.value || ""}
                    onChange={field.onChange}
                    folder="managers"
                  />
                )}
              />
            </div>

            <div className="border-t border-border pt-5 space-y-4">
              <h3 className="font-display text-xl font-semibold text-foreground">
                Personal Account Info
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="m-uname">Manager Name</Label>
                  <Input id="m-uname" {...register("name")} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="m-uphone">Personal Phone</Label>
                  <Input id="m-uphone" {...register("phone")} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Personal Avatar</Label>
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
                  Save Profile Changes
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
