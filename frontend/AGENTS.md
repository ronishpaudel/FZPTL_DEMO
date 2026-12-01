# frontend/AGENTS.md — Frontend Rules (React + Vite + TypeScript + Tailwind CSS)

Inherits all rules from [../AGENTS.md](../AGENTS.md).

## 1. Architecture & Conventions
- **Framework**: React 19 + Vite + React Router v7 + TypeScript (`strict: true`).
- **Styling**: Tailwind CSS with a clean, consistent design system (neutral surface hierarchy, clear status badges, crisp spacing, accessible contrast). Focus on usability, responsiveness, and clarity over gimmicks.
- **API Integration**:
  - Centralize all HTTP calls in `src/lib/api.ts` (typed fetch wrapper or axios instance with base URL `import.meta.env.VITE_API_URL`, automatic `Authorization: Bearer <token>` header, and centralized 401 handling).
  - Never hardcode mock data in pages. Always fetch from and mutate against the real FastAPI backend.
  - Keep TypeScript interfaces in `src/types/` strictly aligned with `backend/app/schemas/`.

## 2. Required Pages & Routes
| Page | Route | Access |
|---|---|---|
| Login | `/login` | Public (redirect if authenticated) |
| Registration | `/register` | Public (redirect if authenticated) |
| Customer Dashboard | `/dashboard` | `CUSTOMER` (and `ADMIN` if browsing) |
| Service Listing | `/services` | Authenticated |
| Service Details | `/services/:id` | Authenticated |
| Booking Creation | `/bookings/new` (accepts `?serviceId=...`) | `CUSTOMER` |
| My Bookings | `/bookings` | `CUSTOMER` |
| Admin Dashboard | `/admin` | `ADMIN` only |
| Admin Service Management | `/admin/services` | `ADMIN` only |
| Admin Booking Management | `/admin/bookings` | `ADMIN` only |

## 3. Protected Routes & RBAC
- Maintain an `AuthProvider` (`src/hooks/useAuth.tsx` or `src/context/AuthContext.tsx`) that hydrates the current user via `GET /api/v1/auth/me` on app load.
- Wrap customer routes and admin routes with a reusable `<ProtectedRoute allowedRoles={[...]}>` guard component:
  - Unauthenticated -> redirect to `/login`.
  - Wrong role (e.g., `CUSTOMER` accessing `/admin/*`) -> redirect to `/dashboard` with a clear notice or render an Access Denied state.

## 4. UX & Component Standards
- **Every async view** must handle 4 states cleanly:
  1. **Loading** (skeleton or spinner)
  2. **Error** (clear alert with retry button)
  3. **Empty** (helpful empty-state message + primary CTA)
  4. **Data** (responsive table/cards + pagination controls)
- **Form Validation**: Validate all forms client-side before submit (email format, password strength, required fields, non-negative price, future booking date/time) AND display server-side validation/conflict errors inline or via toast.
- **Booking Status Badges**: Consistent color-coded `<StatusBadge status={...} />`:
  - `PENDING` (amber), `CONFIRMED` (blue), `IN_PROGRESS` (indigo/purple), `COMPLETED` (emerald), `CANCELLED` (rose/slate).
- **Admin Status Transitions**: Only offer valid next statuses in the UI (matching the backend state machine), while still gracefully handling any backend error if state changed concurrently.
- **Responsiveness**: All dashboards, service grids, and admin booking tables must work cleanly on mobile, tablet, and desktop viewports.
