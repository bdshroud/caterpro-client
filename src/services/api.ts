import { API_BASE_URL, getJwtToken } from "@/lib/auth-client";
import type {
  AdminAnalytics,
  AiChatResponse,
  ApiResponse,
  AppUser,
  Booking,
  BookingStatus,
  Category,
  CateringPackage,
  CustomerAnalytics,
  ManagerAnalytics,
  ManagerProfile,
  NotificationRecord,
  PaymentRecord,
  ReviewRecord,
  UserRole,
} from "@/types";

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(
    message: string,
    status: number,
    code = "API_ERROR",
    details?: unknown
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface FetchOptions extends RequestInit {
  auth?: "required" | "optional" | "none";
}

export async function apiFetch<T>(
  path: string,
  options: FetchOptions = {}
): Promise<ApiResponse<T>> {
  const { auth = "none", headers, ...rest } = options;

  const requestHeaders = new Headers(headers);
  if (!(rest.body instanceof FormData) && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  let usedToken: string | null = null;
  if (auth !== "none") {
    usedToken = await getJwtToken(false);
    if (auth === "required" && !usedToken) {
      throw new ApiClientError(
        "Your session has expired. Please sign in again.",
        401,
        "UNAUTHORIZED"
      );
    }
    if (usedToken) {
      requestHeaders.set("Authorization", `Bearer ${usedToken}`);
    }
  }

  const execute = () =>
    fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: requestHeaders,
      credentials: "include",
    });

  let response = await execute();

  if (response.status === 401 && auth !== "none" && usedToken) {
    const refreshed = await getJwtToken(true);
    if (refreshed && refreshed !== usedToken) {
      requestHeaders.set("Authorization", `Bearer ${refreshed}`);
      response = await execute();
    }
  }

  let json: ApiResponse<T> & {
    error?: { code?: string; details?: unknown };
  };

  try {
    json = await response.json();
  } catch {
    throw new ApiClientError(
      `Unexpected server response (${response.status})`,
      response.status
    );
  }

  if (!response.ok || !json.success) {
    throw new ApiClientError(
      json.message || "Request failed",
      response.status,
      json.error?.code || "API_ERROR",
      json.error?.details
    );
  }

  return json;
}

export const usersApi = {
  getMe: () =>
    apiFetch<{ user: AppUser; managerProfile: ManagerProfile | null }>(
      "/api/users/me",
      { auth: "required" }
    ),
  updateMe: (body: { name?: string; phone?: string; image?: string | null }) =>
    apiFetch<AppUser>("/api/users/me", {
      method: "PATCH",
      body: JSON.stringify(body),
      auth: "required",
    }),
  adminList: (params: Record<string, string | number>) => {
    const qs = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    ).toString();
    return apiFetch<AppUser[]>(`/api/users?${qs}`, { auth: "required" });
  },
  adminGetById: (id: string) =>
    apiFetch<{
      user: AppUser;
      managerProfile: ManagerProfile | null;
      bookingCount: number;
    }>(`/api/users/${id}`, { auth: "required" }),
  adminUpdateRole: (
    id: string,
    body: { role?: UserRole; accountStatus?: "Active" | "Suspended" }
  ) =>
    apiFetch<AppUser>(`/api/users/${id}/role`, {
      method: "PATCH",
      body: JSON.stringify(body),
      auth: "required",
    }),
  createAdmin: (body: {
    email: string;
    name?: string;
    password?: string;
    phone?: string;
  }) =>
    apiFetch<AppUser>("/api/users/admin", {
      method: "POST",
      body: JSON.stringify(body),
      auth: "required",
    }),
  getWishlist: () =>
    apiFetch<CateringPackage[]>("/api/users/me/wishlist", { auth: "required" }),
  toggleWishlist: (packageId: string) =>
    apiFetch<{ saved: boolean; wishlist: string[] }>(
      `/api/users/me/wishlist/${packageId}`,
      { method: "POST", auth: "required" }
    ),
};

export const managersApi = {
  apply: (body: {
    businessName: string;
    businessDescription: string;
    contactNumber: string;
    address: string;
    businessImage?: string;
  }) =>
    apiFetch<ManagerProfile>("/api/managers/apply", {
      method: "POST",
      body: JSON.stringify(body),
      auth: "required",
    }),
  getMe: () =>
    apiFetch<ManagerProfile | null>("/api/managers/me", { auth: "required" }),
  updateMe: (body: Record<string, unknown>) =>
    apiFetch<ManagerProfile>("/api/managers/me", {
      method: "PATCH",
      body: JSON.stringify(body),
      auth: "required",
    }),
  adminList: (params: Record<string, string | number>) => {
    const qs = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    ).toString();
    return apiFetch<ManagerProfile[]>(`/api/managers?${qs}`, {
      auth: "required",
    });
  },
  adminGetById: (id: string) =>
    apiFetch<{
      profile: ManagerProfile;
      packages: CateringPackage[];
      bookings: Booking[];
    }>(`/api/managers/${id}`, { auth: "required" }),
  adminSetApproval: (
    id: string,
    body: { approvalStatus: "Approved" | "Rejected"; rejectionReason?: string }
  ) =>
    apiFetch<ManagerProfile>(`/api/managers/${id}/approval`, {
      method: "PATCH",
      body: JSON.stringify(body),
      auth: "required",
    }),
  adminSetStatus: (id: string, activeStatus: boolean) =>
    apiFetch<ManagerProfile>(`/api/managers/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ activeStatus }),
      auth: "required",
    }),
  adminCreate: (body: {
    email: string;
    name?: string;
    password?: string;
    businessName: string;
    businessDescription: string;
    contactNumber: string;
    address: string;
    businessImage?: string;
  }) =>
    apiFetch<ManagerProfile>("/api/managers/admin", {
      method: "POST",
      body: JSON.stringify(body),
      auth: "required",
    }),
};

export const categoriesApi = {
  list: (includeInactive = false) =>
    apiFetch<Category[]>(
      `/api/categories${includeInactive ? "?includeInactive=true" : ""}`,
      { auth: includeInactive ? "required" : "none" }
    ),
  create: (body: {
    name: string;
    description: string;
    image: string;
    activeStatus: boolean;
  }) =>
    apiFetch<Category>("/api/categories", {
      method: "POST",
      body: JSON.stringify(body),
      auth: "required",
    }),
  update: (id: string, body: Partial<Category>) =>
    apiFetch<Category>(`/api/categories/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
      auth: "required",
    }),
  remove: (id: string) =>
    apiFetch<Category>(`/api/categories/${id}`, {
      method: "DELETE",
      auth: "required",
    }),
};

export const packagesApi = {
  list: (params: Record<string, string | number | boolean | undefined>) => {
    const clean = Object.entries(params).filter(
      ([, v]) => v !== undefined && v !== "" && v !== "all"
    );
    const qs = new URLSearchParams(
      clean.map(([k, v]) => [k, String(v)])
    ).toString();
    return apiFetch<CateringPackage[]>(`/api/packages${qs ? `?${qs}` : ""}`);
  },
  getByIdOrSlug: (idOrSlug: string) =>
    apiFetch<{ package: CateringPackage; reviews: ReviewRecord[] }>(
      `/api/packages/${idOrSlug}`,
      { auth: "optional" }
    ),
  getManagerPackages: () =>
    apiFetch<CateringPackage[]>("/api/packages/manager/my-packages", {
      auth: "required",
    }),
  adminList: (params: Record<string, string | number | boolean | undefined>) => {
    const clean = Object.entries(params).filter(
      ([, v]) => v !== undefined && v !== ""
    );
    const qs = new URLSearchParams(
      clean.map(([k, v]) => [k, String(v)])
    ).toString();
    return apiFetch<CateringPackage[]>(
      `/api/packages/admin/all${qs ? `?${qs}` : ""}`,
      { auth: "required" }
    );
  },
  create: (body: Record<string, unknown>) =>
    apiFetch<CateringPackage>("/api/packages", {
      method: "POST",
      body: JSON.stringify(body),
      auth: "required",
    }),
  update: (id: string, body: Record<string, unknown>) =>
    apiFetch<CateringPackage>(`/api/packages/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
      auth: "required",
    }),
  remove: (id: string) =>
    apiFetch<{ id: string; archived: boolean }>(`/api/packages/${id}`, {
      method: "DELETE",
      auth: "required",
    }),
};

export const bookingsApi = {
  create: (body: {
    packageId: string;
    eventType: string;
    eventDate: string;
    eventLocation: string;
    guestCount: number;
    specialInstructions?: string;
  }) =>
    apiFetch<Booking>("/api/bookings", {
      method: "POST",
      body: JSON.stringify(body),
      auth: "required",
    }),
  getMyBookings: (params: Record<string, string | number> = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    ).toString();
    return apiFetch<Booking[]>(`/api/bookings/my-bookings?${qs}`, {
      auth: "required",
    });
  },
  getManagerBookings: (params: Record<string, string | number> = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    ).toString();
    return apiFetch<Booking[]>(`/api/bookings/manager?${qs}`, {
      auth: "required",
    });
  },
  adminList: (params: Record<string, string | number> = {}) => {
    const clean = Object.entries(params).filter(
      ([, v]) => v !== undefined && v !== ""
    );
    const qs = new URLSearchParams(
      clean.map(([k, v]) => [k, String(v)])
    ).toString();
    return apiFetch<Booking[]>(`/api/bookings?${qs}`, { auth: "required" });
  },
  getById: (id: string) =>
    apiFetch<{
      booking: Booking;
      managerProfile: Partial<ManagerProfile> | null;
      payments: PaymentRecord[];
      review: ReviewRecord | null;
    }>(`/api/bookings/${id}`, { auth: "required" }),
  cancel: (id: string) =>
    apiFetch<Booking>(`/api/bookings/${id}/cancel`, {
      method: "PATCH",
      auth: "required",
    }),
  decision: (
    id: string,
    body: { decision: "Confirmed" | "Rejected"; rejectionReason?: string }
  ) =>
    apiFetch<Booking>(`/api/bookings/${id}/decision`, {
      method: "PATCH",
      body: JSON.stringify(body),
      auth: "required",
    }),
  adminDecision: (
    id: string,
    body: {
      decision: "Approved" | "Confirmed" | "Rejected";
      rejectionReason?: string;
    }
  ) =>
    apiFetch<Booking>(`/api/bookings/${id}/decision`, {
      method: "PATCH",
      body: JSON.stringify(body),
      auth: "required",
    }),
  assignManager: (id: string, managerId: string) =>
    apiFetch<Booking>(`/api/bookings/${id}/assign-manager`, {
      method: "PATCH",
      body: JSON.stringify({ managerId }),
      auth: "required",
    }),
  updateStatus: (
    id: string,
    body: {
      status: Extract<BookingStatus, "Preparation" | "In Progress" | "Completed">;
      note?: string;
    }
  ) =>
    apiFetch<Booking>(`/api/bookings/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(body),
      auth: "required",
    }),
  adminModerate: (
    id: string,
    body: {
      isFlagged?: boolean;
      adminNotes?: string;
      action?: "flag_only" | "cancel_booking";
    }
  ) =>
    apiFetch<Booking>(`/api/bookings/${id}/admin-moderate`, {
      method: "PATCH",
      body: JSON.stringify(body),
      auth: "required",
    }),
};

export const paymentsApi = {
  initiate: (bookingId: string) =>
    apiFetch<{
      gatewayUrl: string;
      transactionId: string;
      amount: number;
      currency: string;
    }>("/api/payments/initiate", {
      method: "POST",
      body: JSON.stringify({ bookingId }),
      auth: "required",
    }),
  getMyPayments: () =>
    apiFetch<PaymentRecord[]>("/api/payments/my-payments", {
      auth: "required",
    }),
  getManagerPayments: () =>
    apiFetch<{
      payments: PaymentRecord[];
      awaitingPaymentBookings: Booking[];
      summary: {
        totalReceivedRevenue: number;
        successfulTransactions: number;
        pendingPaymentsCount: number;
      };
    }>("/api/payments/manager", { auth: "required" }),
  adminList: (params: Record<string, string | number> = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    ).toString();
    return apiFetch<{
      payments: PaymentRecord[];
      stats: { _id: string; count: number; amount: number }[];
      awaitingPaymentBookings: Booking[];
    }>(`/api/payments/admin?${qs}`, { auth: "required" });
  },
};

export const reviewsApi = {
  getPublic: () => apiFetch<ReviewRecord[]>("/api/reviews/public"),
  getByPackage: (packageId: string) =>
    apiFetch<ReviewRecord[]>(`/api/reviews/package/${packageId}`),
  create: (body: { bookingId: string; rating: number; reviewText: string }) =>
    apiFetch<ReviewRecord>("/api/reviews", {
      method: "POST",
      body: JSON.stringify(body),
      auth: "required",
    }),
};

export const notificationsApi = {
  list: (params: Record<string, string | number | boolean> = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    ).toString();
    return apiFetch<{
      notifications: NotificationRecord[];
      unreadCount: number;
    }>(`/api/notifications${qs ? `?${qs}` : ""}`, { auth: "required" });
  },
  markRead: (id: string) =>
    apiFetch<NotificationRecord>(`/api/notifications/${id}/read`, {
      method: "PATCH",
      auth: "required",
    }),
  markAllRead: () =>
    apiFetch<{ modifiedCount: number }>("/api/notifications/read-all", {
      method: "PATCH",
      auth: "required",
    }),
};

export const analyticsApi = {
  getCustomer: () =>
    apiFetch<CustomerAnalytics>("/api/analytics/customer", {
      auth: "required",
    }),
  getManager: () =>
    apiFetch<ManagerAnalytics>("/api/analytics/manager", {
      auth: "required",
    }),
  getAdmin: () =>
    apiFetch<AdminAnalytics>("/api/analytics/admin", { auth: "required" }),
};

export const aiApi = {
  chat: (body: {
    message: string;
    history?: { role: "user" | "assistant"; content: string }[];
    preferences?: {
      eventType?: string;
      guestCount?: number;
      budgetBdt?: number;
      eventDate?: string;
      dietaryNotes?: string;
    };
  }) =>
    apiFetch<AiChatResponse>("/api/ai/chat", {
      method: "POST",
      body: JSON.stringify(body),
      auth: "optional",
    }),
};

export const uploadsApi = {
  uploadImage: async (file: File, folder = "general") => {
    const formData = new FormData();
    formData.append("image", file);
    formData.append("folder", folder);
    return apiFetch<{ url: string; publicId: string }>(
      "/api/uploads/image",
      {
        method: "POST",
        body: formData,
        auth: "required",
      }
    );
  },
};
