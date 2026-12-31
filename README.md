# CaterPro Client (`caterpro-client`)

Editorial catering marketplace, event execution workspace, and multi-role dashboard frontend for **CaterPro**, built with Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, React Hook Form, Zod, and Recharts.

## Project Overview & Purpose

**CaterPro** provides a cohesive culinary discovery and booking experience tailored for weddings, corporate summits, Mezban feasts, and private milestones in Bangladesh. Built with a deep forest green, warm cream, muted terracotta, and editorial serif visual identity, the frontend connects strictly to the `caterpro-server` REST API and Better Auth service without client-side price trust or mocked persistence.

## Features

- **Public Editorial Experience**:
  - Dynamic Homepage (`/`) with Hero photography, MongoDB-backed Featured Packages, Popular Categories, How CaterPro Works, Why Choose CaterPro, Verified Testimonials, Partner CTA, and Contact CTA.
  - Package Discovery (`/packages`) synced with backend search, category filter, min/max BDT price filters, sorting, total result counts, and pagination.
  - Package Detail & Booking Flow (`/packages/[id]`) showcasing photo galleries, full embedded multi-course menus, caterer profile details, verified reviews, and live BDT cost calculation.
  - About (`/about`), Contact (`/contact`), Custom 404, Unauthorized (`/unauthorized`), and Payment Outcome (`/payment/success`, `/payment/fail`, `/payment/cancel`) pages.
- **Authentication & Route Protection**:
  - Better Auth client (`createAuthClient` + `jwtClient()` + `inferAdditionalFields`) supporting email/password login & registration, Google OAuth, persistent sessions across page reloads, automatic JWT bearer attachment & refresh, and role-protected dashboards.
- **Role-Specific Dashboards**:
  - **Customer Dashboard (`/dashboard/customer/**`)**: Overview KPIs, Explore Packages, My Bookings & Payment History, Detailed Booking & Event Progress Tracker, SSLCommerz Pay Now after event completion, Pending booking cancellation, Verified Review submission, Partner Application, and Profile management.
  - **Catering Manager Dashboard (`/dashboard/manager/**`)**: Approved-manager guard, KPI & Recharts analytics (`MonthlyRevenueChart`, `StatusDistributionChart`, `PopularPackagesChart`), Full Package CRUD with dynamic `useFieldArray` Menu Item builder & Cloudinary uploads, assigned booking visibility, Event Progression (`Approved -> Preparation -> In Progress -> Completed`), Payments & Settlements ledger, and Business Profile management.
  - **Admin Dashboard (`/dashboard/admin/**`)**: Platform Analytics & Recharts dashboards, Manager Approval/Activation & inspection, Customer Search & Role/Status management, Package moderation & featuring, Category CRUD, status-specific Booking Management pages, admin approval/rejection and manager assignment, and Transactions ledger.
- **CaterPro Assistant**: Interactive floating concierge chat powered by the backend Gemini 3.8 Flash service, displaying verified MongoDB package recommendation cards with direct links.

## Technology Stack & Packages Used

| Package | Purpose |
| :--- | :--- |
| `next` (`16.5.2`), `react` (`19.3.1`) | App Router framework and server/client rendering |
| `typescript` (`^5`), `tailwindcss` (`4.3.3`) | Type safety and utility-first editorial design tokens |
| `better-auth` (`better-auth/react`, `jwtClient`) | Session management, Google OAuth, and JWT token acquisition |
| `@tanstack/react-query` | Server state caching, pagination, mutations, and invalidation |
| `react-hook-form`, `@hookform/resolvers`, `zod` | Accessible schema-validated forms & dynamic menu arrays |
| `recharts` | Manager & Admin revenue and status distribution charts |
| `lucide-react`, `motion`, `sonner` | Icons, subtle transitions, and toast notifications |
| `@radix-ui/*` primitives | Accessible Dialog, AlertDialog, Select, DropdownMenu, Tabs, Switch |

## Installation

```bash
git clone https://github.com/bdshroud/caterpro-client.git
cd caterpro-client
npm install --legacy-peer-deps
cp .env.example .env.local
```

Run locally (with `caterpro-server` running on `http://localhost:5000`):

```bash
npm run dev
```

Build and verify for production:

```bash
npx tsc --noEmit
npm run lint
npm run build
npm start
```

## Environment Variables

| Variable | Description |
| :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Backend URL for `caterpro-server` and the Next.js `/api/*` rewrite destination (e.g. `http://localhost:5000` or `https://caterpro-api.onrender.com`) |
| `NEXT_PUBLIC_APP_URL` | Public frontend URL (e.g. `http://localhost:3000` or `https://caterpro.vercel.app`) |
| `NEXT_PUBLIC_API_PROXY` | Optional. Omit or set to `true` for same-origin `/api/*` proxying. Set to `false` only for direct cross-origin API calls |
| `API_URL` | Optional server-only rewrite override. When set, it takes precedence over `NEXT_PUBLIC_API_URL` for the `/api/*` destination |

> All sensitive secrets (`BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `GEMINI_API_KEY`, `SSL_STORE_PASSWORD`, `CLOUDINARY_API_SECRET`, `ADMIN_PASSWORD`) live exclusively on `caterpro-server` and are never bundled into the client.

## Authentication, Payment & AI Architecture

- **Auth & JWT Flow**: `src/lib/auth-client.ts` connects to `caterpro-server` with `credentials: "include"` and fetches short-lived asymmetric JWTs via `authClient.token()`. `src/services/api.ts` attaches `Authorization: Bearer <token>` on authenticated API calls and automatically refreshes expired tokens once on `401`.
- **Route Guards**: `src/components/shared/RouteGuard.tsx` verifies authentication, role (`customer`, `manager`, `admin`), and active/approved `ManagerProfile` state before rendering dashboard routes.
- **Global Theme System**: `src/providers/ThemeProvider.tsx` provides Light, Dark, and System preferences with localStorage persistence and a pre-hydration script that prevents theme flashing.
- **Pay After Completion**: The "Pay Full Amount" action on `/dashboard/customer/bookings/[id]` and `/dashboard/customer/bookings` is unlocked strictly when `bookingStatus === "Completed"` and `paymentStatus !== "Paid"`, redirecting to SSLCommerz's hosted checkout and landing back on `/payment/success`, `/payment/fail`, or `/payment/cancel` after server-side validation.
- **CaterPro Assistant**: `src/components/ai/CaterProAssistantWidget.tsx` sends user requirements and optional guest/budget/date filters to `POST /api/ai/chat`, rendering database-verified package recommendation cards.

## Admin Setup Note

Public registration always assigns the `customer` role. Administrator accounts are bootstrapped securely on `caterpro-server` via `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables (never hardcoded in client or server code). Sign in via `/login` using your configured admin credentials to access `/dashboard/admin`.

## Deployment Instructions (Vercel)

1. Deploy `caterpro-server` first to obtain your live API URL (`https://caterpro-api.onrender.com`).
2. Import `caterpro-client` into Vercel (see `vercel.json` for `npm install --legacy-peer-deps` and `npm run build`).
3. Set Vercel environment variables:
   - `NEXT_PUBLIC_API_URL=https://<your-render-domain>`
   - `NEXT_PUBLIC_APP_URL=https://<your-vercel-domain>`
   - Leave `NEXT_PUBLIC_API_PROXY` unset (the default is same-origin proxying)
4. Update `CLIENT_URL` on `caterpro-server` to `https://<your-vercel-domain>` so Better Auth CORS, cookies (`SameSite=None; Secure`), and OAuth callbacks work seamlessly.

## Repository & Live URLs

- **Live Website URL**:      https://caterpro-client-one.vercel.app
- **Client Repository URL**: https://github.com/bdshroud/caterpro-client
- **Server Repository URL**: https://github.com/bdshroud/caterpro-server

## Screenshots

- *Add screenshots of the Homepage, Package Discovery, Customer Booking Progress, Manager Analytics, and Admin Command dashboards after deployment.*
