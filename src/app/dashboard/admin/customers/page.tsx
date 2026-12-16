"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Search } from "lucide-react";
import { toast } from "sonner";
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
import { ApiClientError, usersApi } from "@/services/api";
import type { AppUser, UserRole } from "@/types";

export default function AdminCustomersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [inspectId, setInspectId] = useState<string | null>(null);
  const [pendingChange, setPendingChange] = useState<{
    user: AppUser;
    role?: UserRole;
    accountStatus?: "Active" | "Suspended";
  } | null>(null);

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
      <div>
        <h2 className="font-display text-3xl font-bold text-primary">
          Manage Customers &amp; User Roles
        </h2>
        <p className="text-sm text-muted-foreground">
          Search users by name or email, inspect profiles, and manage authorized
          roles or suspension state.
        </p>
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
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <p className="font-semibold text-sm">{u.name}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                  </TableCell>
                  <TableCell className="text-xs">
                    {u.phone || "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="capitalize">
                      {u.role}
                    </Badge>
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
                      <Select
                        value={u.role}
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
                          <SelectItem value="admin">admin</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        size="sm"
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
                        {u.accountStatus === "Active" ? "Suspend" : "Restore"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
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
                  {detailQuery.data.data.user.role}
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
    </div>
  );
}
