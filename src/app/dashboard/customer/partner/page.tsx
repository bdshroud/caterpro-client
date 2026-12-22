"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, Loader2, Send } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { ImageUploadField } from "@/components/shared/ImageUploadField";
import { ApprovalStatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/providers/AppProviders";
import { managerApplySchema } from "@/schemas";
import { ApiClientError, managersApi } from "@/services/api";

type ApplyValues = z.infer<typeof managerApplySchema>;

export default function PartnerApplicationPage() {
  const { managerProfile, refreshProfile } = useAuth();
  const queryClient = useQueryClient();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ApplyValues>({
    resolver: zodResolver(managerApplySchema),
    defaultValues: {
      businessName: managerProfile?.businessName || "",
      businessDescription: managerProfile?.businessDescription || "",
      contactNumber: managerProfile?.contactNumber || "",
      address: managerProfile?.address || "",
      businessImage: managerProfile?.businessImage || "",
    },
  });

  const applyMutation = useMutation({
    mutationFn: (values: ApplyValues) => managersApi.apply(values),
    onSuccess: async () => {
      await refreshProfile();
      void queryClient.invalidateQueries({ queryKey: ["manager-profile"] });
      toast.success("Partner application submitted for Admin approval!");
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Failed to submit application"
      );
    },
  });

  const isPending = managerProfile?.approvalStatus === "Pending";
  const isApproved = managerProfile?.approvalStatus === "Approved";

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-primary">
          Become a Catering Partner
        </h2>
        <p className="text-sm text-muted-foreground">
          Catering Manager accounts require Administrator review and approval
          before publishing packages.
        </p>
      </div>

      {managerProfile ? (
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Application Status
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-primary">
                {managerProfile.businessName}
              </h3>
            </div>
            <ApprovalStatusBadge status={managerProfile.approvalStatus} />
          </div>

          {isPending ? (
            <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <Clock className="h-5 w-5 shrink-0" />
              <span>
                Your application is currently under Administrator review. Once
                approved, your role will upgrade to Catering Manager.
              </span>
            </div>
          ) : isApproved ? (
            <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>
                Your kitchen is approved! Refresh or sign in again to access
                the Catering Manager Dashboard.
              </span>
            </div>
          ) : (
            <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-destructive dark:bg-red-950/40">
              Previous application was declined:{" "}
              {managerProfile.rejectionReason || "Please update details and reapply."}
            </div>
          )}
        </Card>
      ) : null}

      {!isPending && !isApproved ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl text-primary">
              Business Verification Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit((vals) => applyMutation.mutate(vals))}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="b-name">Catering Business Name</Label>
                  <Input
                    id="b-name"
                    placeholder="Dastarkhwan Royal Catering"
                    {...register("businessName")}
                  />
                  {errors.businessName ? (
                    <p className="text-xs text-destructive">
                      {errors.businessName.message}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="b-phone">Business Contact Number</Label>
                  <Input
                    id="b-phone"
                    placeholder="+8801711000101"
                    {...register("contactNumber")}
                  />
                  {errors.contactNumber ? (
                    <p className="text-xs text-destructive">
                      {errors.contactNumber.message}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="b-address">Kitchen / Office Address</Label>
                <Input
                  id="b-address"
                  placeholder="Road 71, Gulshan 2, Dhaka 1212"
                  {...register("address")}
                />
                {errors.address ? (
                  <p className="text-xs text-destructive">
                    {errors.address.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="b-desc">Culinary Specialty &amp; Capacity</Label>
                <Textarea
                  id="b-desc"
                  placeholder="Describe your signature cuisines, event capacity, hygiene practices..."
                  {...register("businessDescription")}
                />
                {errors.businessDescription ? (
                  <p className="text-xs text-destructive">
                    {errors.businessDescription.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label>Business Banner / Logo Image</Label>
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

              <Button type="submit" disabled={applyMutation.isPending}>
                {applyMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting Application...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Submit Partner Application
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
