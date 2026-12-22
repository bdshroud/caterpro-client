import { Badge } from "@/components/ui/badge";
import type {
  AccountStatus,
  BookingStatus,
  ManagerApprovalStatus,
  PaymentStatus,
  TransactionStatus,
} from "@/types";

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const variantMap: Record<
    BookingStatus,
    "warning" | "info" | "accent" | "success" | "destructive" | "secondary"
  > = {
    Pending: "warning",
    Approved: "info",
    Confirmed: "info",
    Preparation: "accent",
    "In Progress": "accent",
    Completed: "success",
    Rejected: "destructive",
    Cancelled: "secondary",
  };
  return <Badge variant={variantMap[status] || "secondary"}>{status}</Badge>;
}

export function PaymentStatusBadge({
  status,
}: {
  status: PaymentStatus | TransactionStatus;
}) {
  const variantMap: Record<
    string,
    "warning" | "success" | "destructive" | "secondary" | "info"
  > = {
    Pending: "warning",
    Paid: "success",
    Failed: "destructive",
    Cancelled: "secondary",
    Refunded: "info",
  };
  return <Badge variant={variantMap[status] || "secondary"}>{status}</Badge>;
}

export function ApprovalStatusBadge({
  status,
}: {
  status: ManagerApprovalStatus;
}) {
  const variantMap: Record<
    ManagerApprovalStatus,
    "warning" | "success" | "destructive"
  > = {
    Pending: "warning",
    Approved: "success",
    Rejected: "destructive",
  };
  return <Badge variant={variantMap[status] || "warning"}>{status}</Badge>;
}

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  return (
    <Badge variant={status === "Active" ? "success" : "destructive"}>
      {status}
    </Badge>
  );
}
