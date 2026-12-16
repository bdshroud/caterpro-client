"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye, Search } from "lucide-react";
import {
  DashboardSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/shared/StateFeedback";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/shared/StatusBadge";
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
import { formatBdt, formatDate } from "@/lib/utils";
import { bookingsApi, managersApi } from "@/services/api";
import type { Booking } from "@/types";

export default function AdminBookingsPage() {
  const [search, setSearch] = useState("");
  const [managerId, setManagerId] = useState("all");
  const [bookingStatus, setBookingStatus] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [inspectBooking, setInspectBooking] = useState<Booking | null>(null);

  const managersQuery = useQuery({
    queryKey: ["admin", "managers-filter"],
    queryFn: () => managersApi.adminList({ limit: 100 }),
  });

  const bookingsQuery = useQuery({
    queryKey: [
      "admin",
      "bookings",
      { search, managerId, bookingStatus, paymentStatus, dateFrom, dateTo },
    ],
    queryFn: () =>
      bookingsApi.adminList({
        search,
        managerId,
        bookingStatus,
        paymentStatus,
        dateFrom,
        dateTo,
        limit: 50,
      }),
  });

  const bookings = bookingsQuery.data?.data ?? [];
  const managers = managersQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-primary">
          Manage Platform Bookings
        </h2>
        <p className="text-sm text-muted-foreground">
          Monitor every booking across customers and catering managers, inspect
          snapshots, and audit suspicious activity.
        </p>
      </div>

      <Card className="p-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2 space-y-1">
          <Label>Search Customer / Venue</Label>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Customer name, email, package..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label>Manager</Label>
          <Select value={managerId} onValueChange={setManagerId}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Managers</SelectItem>
              {managers.map((m) => {
                const uid =
                  typeof m.user === "object" ? m.user.id || m.user._id || "" : m.user;
                return (
                  <SelectItem key={m._id} value={uid}>
                    {m.businessName}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label>Booking Status</Label>
          <Select value={bookingStatus} onValueChange={setBookingStatus}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {[
                "Pending",
                "Confirmed",
                "Preparation",
                "In Progress",
                "Completed",
                "Rejected",
                "Cancelled",
              ].map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label>Payment Status</Label>
          <Select value={paymentStatus} onValueChange={setPaymentStatus}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Payments</SelectItem>
              {["Pending", "Paid", "Failed", "Refunded"].map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label>From</Label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label>To</Label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {bookingsQuery.isLoading ? (
        <DashboardSkeleton />
      ) : bookingsQuery.isError ? (
        <ErrorState
          message={bookingsQuery.error.message}
          onRetry={() => void bookingsQuery.refetch()}
        />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No Bookings Found"
          description="No bookings match the selected filters."
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Manager</TableHead>
                <TableHead>Package &amp; Event</TableHead>
                <TableHead>Date / Guests</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.map((b) => {
                const customer =
                  typeof b.customer === "object" ? b.customer : null;
                const manager =
                  typeof b.manager === "object" ? b.manager : null;
                return (
                  <TableRow key={b._id}>
                    <TableCell>
                      <p className="font-semibold text-sm">{customer?.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {customer?.email}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm">
                      {manager?.name || "Manager"}
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-sm">
                        {b.packageSnapshot.packageName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {b.eventType}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs">
                      <p>{formatDate(b.eventDate)}</p>
                      <p className="font-mono">{b.guestCount} guests</p>
                    </TableCell>
                    <TableCell className="font-mono font-semibold text-primary">
                      {formatBdt(b.totalBookingAmount)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <BookingStatusBadge status={b.bookingStatus} />
                        <PaymentStatusBadge status={b.paymentStatus} />
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setInspectBooking(b)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog
        open={Boolean(inspectBooking)}
        onOpenChange={(open) => !open && setInspectBooking(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {inspectBooking?.packageSnapshot.packageName}
            </DialogTitle>
            <DialogDescription>
              Booking ID: {inspectBooking?._id}
            </DialogDescription>
          </DialogHeader>
          {inspectBooking ? (
            <div className="space-y-3 text-sm">
              <p>
                <strong>Event:</strong> {inspectBooking.eventType} on{" "}
                {formatDate(inspectBooking.eventDate)}
              </p>
              <p>
                <strong>Location:</strong> {inspectBooking.eventLocation}
              </p>
              <p>
                <strong>Snapshot Price:</strong>{" "}
                {formatBdt(inspectBooking.packagePriceSnapshot)} ×{" "}
                {inspectBooking.guestCount} guests ={" "}
                <strong className="text-primary">
                  {formatBdt(inspectBooking.totalBookingAmount)}
                </strong>
              </p>
              {inspectBooking.specialInstructions ? (
                <p>
                  <strong>Instructions:</strong>{" "}
                  {inspectBooking.specialInstructions}
                </p>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
