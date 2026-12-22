export type UserRole = "customer" | "manager" | "admin";
export type AccountStatus = "Active" | "Suspended";
export type ManagerApprovalStatus = "Pending" | "Approved" | "Rejected";
export type BookingStatus =
  | "Pending"
  | "Approved"
  | "Confirmed"
  | "Preparation"
  | "In Progress"
  | "Completed"
  | "Rejected"
  | "Cancelled";
export type PaymentStatus = "Pending" | "Paid" | "Failed" | "Refunded";
export type TransactionStatus =
  | "Pending"
  | "Paid"
  | "Failed"
  | "Cancelled"
  | "Refunded";

export interface ApiMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: ApiMeta;
}

export interface AppUser {
  id: string;
  _id?: string;
  name: string;
  email: string;
  image?: string | null;
  phone?: string | null;
  role: UserRole;
  isMasterAdmin?: boolean;
  accountStatus: AccountStatus;
  wishlist?: string[];
  createdAt?: string;
}

export interface ManagerProfile {
  _id: string;
  user: string | AppUser;
  businessName: string;
  businessDescription: string;
  contactNumber: string;
  address: string;
  businessImage: string;
  approvalStatus: ManagerApprovalStatus;
  activeStatus: boolean;
  rejectionReason?: string;
  packageCount?: number;
  bookingCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  _id: string;
  name: string;
  description: string;
  image: string;
  slug: string;
  activeStatus: boolean;
  packageCount?: number;
  createdAt: string;
}

export interface MenuItem {
  _id?: string;
  name: string;
  image?: string;
  description: string;
  foodCategory: string;
  additionalInfo?: string;
}

export interface CateringPackage {
  _id: string;
  packageName: string;
  slug: string;
  description: string;
  category: Category | string;
  packageImages: string[];
  pricePerPerson: number;
  minimumGuests: number;
  includedMenuItems: MenuItem[];
  additionalInfo?: string;
  manager: string | AppUser;
  managerProfile?: Partial<ManagerProfile> | string;
  featuredStatus: boolean;
  publishedStatus: boolean;
  isArchived: boolean;
  averageRating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BookingStatusHistoryItem {
  status: BookingStatus;
  changedBy: string;
  note?: string;
  changedAt: string;
}

export interface Booking {
  _id: string;
  customer: string | AppUser;
  manager: string | AppUser;
  package: string | Partial<CateringPackage>;
  packageSnapshot: {
    packageName: string;
    slug: string;
    description: string;
    categoryName: string;
    packageImages: string[];
    pricePerPerson: number;
    minimumGuests: number;
    includedMenuItems: MenuItem[];
    additionalInfo?: string;
  };
  eventType: string;
  eventDate: string;
  eventLocation: string;
  guestCount: number;
  packagePriceSnapshot: number;
  totalBookingAmount: number;
  specialInstructions: string;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  managerHistory?: {
    manager: string;
    changedBy: string;
    note?: string;
    changedAt: string;
  }[];
  isFlagged?: boolean;
  adminNotes?: string;
  statusHistory: BookingStatusHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  _id: string;
  booking: string | Partial<Booking>;
  customer: string | AppUser;
  manager: string | AppUser;
  transactionId: string;
  amount: number;
  currency: string;
  paymentGateway: string;
  paymentMethod: string;
  transactionStatus: TransactionStatus;
  gatewayTransactionRef?: string;
  verificationDetails?: Record<string, unknown> | null;
  paymentTimestamp?: string | null;
  createdAt: string;
}

export interface ReviewRecord {
  _id: string;
  customer: string | AppUser;
  manager: string;
  package: string | Partial<CateringPackage>;
  booking: string;
  rating: number;
  reviewText: string;
  createdAt: string;
}

export interface NotificationRecord {
  _id: string;
  user: string;
  title: string;
  message: string;
  notificationType: string;
  relatedBooking?: string | null;
  readStatus: boolean;
  createdAt: string;
}

export interface CustomerAnalytics {
  kpis: {
    totalBookings: number;
    pendingRequests: number;
    confirmedBookings: number;
    completedEvents: number;
    totalAmountPaid: number;
  };
  recentBookings: Booking[];
}

export interface ManagerAnalytics {
  kpis: {
    totalPackages: number;
    totalBookings: number;
    bookingRequests: number;
    confirmedBookings: number;
    completedEvents: number;
    completedAwaitingPayment: number;
    totalRevenueReceived: number;
    successfulTransactions: number;
  };
  monthlyRevenue: { month: string; revenue: number; transactions: number }[];
  bookingStatusDistribution: { status: string; count: number }[];
  mostPopularPackages: {
    packageId: string;
    packageName: string;
    bookings: number;
    guests: number;
    revenue: number;
  }[];
}

export interface AdminAnalytics {
  kpis: {
    totalCustomers: number;
    totalManagers: number;
    approvedManagers: number;
    pendingManagers: number;
    totalPackages: number;
    totalBookings: number;
    completedEvents: number;
    totalRevenueReceived: number;
    successfulTransactions: number;
  };
  monthlyRevenue: { month: string; revenue: number; transactions: number }[];
  paymentStatusDistribution: { status: string; count: number; amount: number }[];
  bookingStatusDistribution: { status: string; count: number }[];
  mostPopularPackages: {
    packageId: string;
    packageName: string;
    bookings: number;
    revenue: number;
  }[];
}

export interface AiPackageRecommendation {
  _id: string;
  slug: string;
  packageName: string;
  pricePerPerson: number;
  minimumGuests: number;
  packageImages: string[];
  category?: { name: string; slug: string };
  managerProfile?: { businessName: string; address: string };
  averageRating: number;
  estimatedTotal: number | null;
}

export interface AiChatResponse {
  reply: string;
  recommendedPackages: AiPackageRecommendation[];
  suggestedQuestions: string[];
  checkedDate: string | null;
}
