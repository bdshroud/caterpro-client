"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Crown, Eye, Loader2, Search, ShieldCheck, UserPlus } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import {
  DashboardSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/shared/StateFeedback";
import { AccountStatusBadge } from "@/components/shared/StatusBadge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import { useAuth } from "@/providers/AppProviders";
import { adminCreateAdminSchema } from "@/schemas";
import { ApiClientError, usersApi } from "@/services/api";
import type { AppUser, UserRole } from "@/types";

type CreateAdminFormValues = z.infer<typeof adminCreateAdminSchema>;

export default function AdminCustomersPage() {
  const { user: currentUser } = useAuth();
  const isViewerMasterAdmin = Boolean(currentUser?.isMasterAdmin);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [inspectId, setInspectId] = useState<string | null>(null);
  const [createAdminOpen, setCreateAdminOpen] = useState(false);
  const [pendingChange, setPendingChange] = useState<{
    user: AppUser;
    role?: UserRole;
    accountStatus?: "Active" | "Suspended";
  } | null>(null);

  const createForm = useForm<CreateAdminFormValues>({
    resolver: zodResolver(adminCreateAdminSchema),
    defaultValues: {
      email: "",
      name: "",
      password: "",
      phone: "",
    },
  });

  const query = useQuery({
    queryKey: ["admin", "users", search, roleFilter],
    queryFn: () =>
      usersApi.adminList({ search, role: roleFilter, limit: 50 }),
  });

  const detailQuery = useQuery({
    queryKey: ["admin", "user-detail", inspectId],
    queryFn: () => usersApi.adminGetById(inspectId!),
    enabled: Boolean(inspectId),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      role,
      accountStatus,
    }: {
      id: string;
      role?: UserRole;
      accountStatus?: "Active" | "Suspended";
    }) => usersApi.adminUpdateRole(id, { role, accountStatus }),
    onSuccess: () => {
      toast.success("User authorization updated");
      setPendingChange(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics", "admin"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError ? err.message : "Failed to update user"
      );
      setPendingChange(null);
    },
  });

  const createAdminMutation = useMutation({
    mutationFn: (values: CreateAdminFormValues) =>
      usersApi.createAdmin({
        email: values.email,
        name: values.name || undefined,
        password: values.password || undefined,
        phone: values.phone || undefined,
      }),
    onSuccess: (res) => {
      toast.success(
        `${res.data.name} is now an active CaterPro Administrator`
      );
      setCreateAdminOpen(false);
      createForm.reset();
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics", "admin"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Failed to provision administrator"
      );
    },
  });

  if (query.isLoading) return <DashboardSkeleton />;

  if (query.isError) {
    return (
      <ErrorState
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const users = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-3xl font-bold text-primary">
            Manage Customers &amp; User Roles
          </h2>
          <p className="text-sm text-muted-foreground">
            Search users by name or email, inspect profiles, and manage
            authorized roles or suspension state.
          </p>
        </div>
        {isViewerMasterAdmin ? (
          <Button onClick={() => setCreateAdminOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Appoint Admin
          </Button>
        ) : null}
      </div>

      <Card className="p-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by user name or email..."
            className="pl-9"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="customer">Customer</SelectItem>
            <SelectItem value="manager">Manager</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
          </SelectContent>
        </Select>
      </Card>

      {users.length === 0 ? (
        <EmptyState
          title="No Users Found"
          description="No registered users matched your search."
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Controls</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => {
                const isTargetMaster = Boolean(u.isMasterAdmin);
                const lockAdminControls =
                  isTargetMaster ||
                  (!isViewerMasterAdmin && u.role === "admin");

                return (
                <TableRow key={u.id}>
                  <TableCell>
                    <p className="font-semibold text-sm">{u.name}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                  </TableCell>
                  <TableCell className="text-xs">
                    {u.phone || "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="secondary" className="capitalize">
                        {u.role}
                      </Badge>
                      {isTargetMaster ? (
                        <Badge
                          variant="accent"
                          className="gap-1 text-[11px]"
                        >
                          <Crown className="h-3 w-3" />
                          Master Admin
                        </Badge>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <AccountStatusBadge status={u.accountStatus} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(u.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setInspectId(u.id)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      {isTargetMaster ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary/50 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                          <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                          Protected
                        </span>
                      ) : (
                        <>
                          <Select
                            value={u.role}
                            disabled={lockAdminControls}
                            onValueChange={(newRole) =>
                              setPendingChange({
                                user: u,
                                role: newRole as UserRole,
                              })
                            }
                          >
                            <SelectTrigger className="h-8 w-32 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="customer">customer</SelectItem>
                              <SelectItem value="manager">manager</SelectItem>
                              <SelectItem
                                value="admin"
                                disabled={!isViewerMasterAdmin}
                              >
                                admin
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            disabled={lockAdminControls}
                            variant={
                              u.accountStatus === "Active"
                                ? "ghost"
                                : "outline"
                            }
                            className={
                              u.accountStatus === "Active"
                                ? "text-destructive"
                                : ""
                            }
                            onClick={() =>
                              setPendingChange({
                                user: u,
                                accountStatus:
                                  u.accountStatus === "Active"
                                    ? "Suspended"
                                    : "Active",
                              })
                            }
                          >
                            {u.accountStatus === "Active"
                              ? "Suspend"
                              : "Restore"}
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Inspect User Modal */}
      <Dialog
        open={Boolean(inspectId)}
        onOpenChange={(open) => !open && setInspectId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{detailQuery.data?.data.user.name}</DialogTitle>
            <DialogDescription>
              {detailQuery.data?.data.user.email}
            </DialogDescription>
          </DialogHeader>
          {detailQuery.data ? (
            <div className="space-y-2 text-sm">
              <p>
                <span className="font-semibold">Role:</span>{" "}
                <span className="capitalize">
                  {detailQuery.data.data.user.isMasterAdmin
                    ? "Master Admin"
                    : detailQuery.data.data.user.role}
                </span>
              </p>
              <p>
                <span className="font-semibold">Phone:</span>{" "}
                {detailQuery.data.data.user.phone || "Not provided"}
              </p>
              <p>
                <span className="font-semibold">Bookings Count:</span>{" "}
                {detailQuery.data.data.bookingCount}
              </p>
              {detailQuery.data.data.managerProfile ? (
                <p>
                  <span className="font-semibold">Caterer Business:</span>{" "}
                  {detailQuery.data.data.managerProfile.businessName} (
                  {detailQuery.data.data.managerProfile.approvalStatus})
                </p>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(pendingChange)}
        onOpenChange={(open) => !open && setPendingChange(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Authorization Change</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingChange?.role
                ? `Change ${pendingChange.user.name}'s role to "${pendingChange.role}"?`
                : `Set ${pendingChange?.user.name}'s account status to "${pendingChange?.accountStatus}"?`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                pendingChange &&
                updateMutation.mutate({
                  id: pendingChange.user.id,
                  role: pendingChange.role,
                  accountStatus: pendingChange.accountStatus,
                })
              }
            >
              Confirm Update
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Master Admin: Appoint / Provision Sub-Admin Dialog */}
      <Dialog
        open={createAdminOpen}
        onOpenChange={(open) => {
          setCreateAdminOpen(open);
          if (!open) createForm.reset();
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Appoint Administrator</DialogTitle>
            <DialogDescription>
              Grant standard Admin privileges to an existing account by email, or
              provide Name and Password to provision a new administrator.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={createForm.handleSubmit((values) =>
              createAdminMutation.mutate(values)
            )}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="admin-email">Email Address</Label>
              <Input
                id="admin-email"
                type="email"
                placeholder="ops.admin@caterpro.com"
                {...createForm.register("email")}
              />
              {createForm.formState.errors.email ? (
                <p className="text-xs text-destructive">
                  {createForm.formState.errors.email.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-name">
                Full Name (required if creating new account)
              </Label>
              <Input
                id="admin-name"
                placeholder="Operations Lead"
                {...createForm.register("name")}
              />
              {createForm.formState.errors.name ? (
                <p className="text-xs text-destructive">
                  {createForm.formState.errors.name.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-password">
                Initial Password (min 8 chars, required if new)
              </Label>
              <Input
                id="admin-password"
                type="password"
                placeholder="••••••••"
                {...createForm.register("password")}
              />
              {createForm.formState.errors.password ? (
                <p className="text-xs text-destructive">
                  {createForm.formState.errors.password.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-phone">Phone (Optional)</Label>
              <Input
                id="admin-phone"
                placeholder="+8801700000000"
                {...createForm.register("phone")}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateAdminOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createAdminMutation.isPending}
              >
                {createAdminMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Provisioning...
                  </>
                ) : (
                  "Appoint Admin"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
