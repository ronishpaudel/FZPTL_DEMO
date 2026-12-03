# Demo Video, Screenshots & Technical Interview Guide

Use this checklist to record your demo video (Section 14), capture UI screenshots (Section 10), and review key talking points for the 30–45 minute technical discussion (Section 13).

---

## 1. Screenshots Checklist (`docs/screenshots/`)

Start both Backend and Frontend locally, log in with the seeded demo accounts, and capture clean screenshots saved in `docs/screenshots/`:

1. `01-landing.png` — Public landing page (`/`)
2. `02-login.png` — Login page (`/login`)
3. `03-customer-services.png` — Service Catalog with filters (`/services`)
4. `04-create-booking.png` — Booking creation form & order summary (`/bookings/new`)
5. `05-my-bookings.png` — Customer booking history (`/bookings`)
6. `06-admin-dashboard.png` — Admin KPIs & user directory (`/admin`)
7. `07-admin-bookings.png` — Admin booking status workflow table (`/admin/bookings`)
8. `08-swagger-docs.png` — FastAPI Swagger UI (`http://localhost:8000/docs`)

---

## 2. Demo Video Script (3–5 Minutes — Section 14)

1. **Intro & Running App (30s)**:
   - Show the landing page (`/`), explain what the Service Booking & Order Management System does, and show Swagger docs (`http://localhost:8000/docs`) running.
2. **Customer Flow (90s)**:
   - Register a new customer account (or use Demo Customer `customer@fzptl.com`).
   - Browse `/services`, use search, category filter, and price sort.
   - Open a service detail page (`/services/:id`) and click **Book This Service**.
   - Pick a future date/time, add notes, and submit -> lands on `/bookings` with status `PENDING`.
   - **Edge case demo**: Try booking the exact same service & overlapping time slot -> show the `409 Conflict` error alert clearly displayed in the UI!
   - Cancel the pending booking with a reason -> show status becomes `CANCELLED`.
3. **Admin Flow & State Machine (60s)**:
   - Sign in as Demo Admin (`admin@fzptl.com` / `Admin@12345`).
   - Show `/admin` overview KPIs and User Directory.
   - Open `/admin/services`: create or toggle availability on a service.
   - Open `/admin/bookings`: filter by status/date, advance a booking `PENDING -> CONFIRMED -> IN_PROGRESS -> COMPLETED`, and point out that terminal states (`COMPLETED`, `CANCELLED`) offer no further transitions.
4. **Architecture & Challenges (45s)**:
   - Briefly show the repo folder structure (`backend/app/{api,services,repositories,models,schemas}` and `frontend/src/{pages,components,lib,types}`).
   - Mention how row-level locking (`SELECT ... FOR UPDATE`) + partial unique index prevent double-booking, and how `pytest` verifies 24 automated test cases.

---

## 3. Follow-Up Technical Discussion Cheat Sheet (Section 13)

| Interview Question | Concise Answer Based on Our Code |
|---|---|
| **Database schema & relationships** | Three normalized tables (`users`, `services`, `bookings`) using UUID PKs, `TIMESTAMPTZ` UTC timestamps, `Numeric(10, 2)` for money, `ON DELETE RESTRICT` FKs, and a price snapshot (`bookings.total_price`) so future service price edits don't alter past orders. |
| **Auth & authorization** | Passwords hashed with Argon2id (`argon2-cffi`); stateless JWT access tokens signed with `PyJWT` (`sub`, `role`, `exp`). Public `/auth/register` hardcodes `role=CUSTOMER`. Dependencies `get_current_user` and `require_admin` guard routes. |
| **Preventing unauthorized booking modifications** | `BookingService.get_booking_details` and `cancel_my_booking` verify `booking.customer_id == current_user.id` (raising `403 FORBIDDEN` on mismatch). Customers can only cancel `PENDING` or `CONFIRMED` bookings; status progression requires `ADMIN` + valid transitions in `ALLOWED_TRANSITIONS`. |
| **Handling concurrent booking requests** | Inside a DB transaction, `BookingService.create_booking` locks the target `services` row (`SELECT ... FOR UPDATE`), runs a duration-aware overlap check against non-cancelled bookings, inserts, and commits. PostgreSQL partial unique index `uq_bookings_active_service_slot` on `(service_id, scheduled_at) WHERE status <> 'CANCELLED'` serves as the final safety net (`IntegrityError` -> `409 Conflict`). |
| **API error-handling strategy** | Centralized handlers in `app/core/exceptions.py` catch custom domain exceptions (`AppException`), Pydantic `422` errors, `StarletteHTTPException`, and unexpected `500` errors into a single envelope `{ "error": { "code", "message", "details" } }`. |
| **Potential performance bottlenecks** | N+1 queries on booking lists (solved with `joinedload(Booking.service, Booking.customer)`), unbounded list responses (solved with pagination `page_size <= 100`), and heavy catalog reads (addressed with optional Redis caching). |
| **How Redis caching is implemented** | `app/core/cache.py` caches paginated `GET /services` payloads keyed by SHA-256 of query filters + a version integer (`fzptl:services:v{n}:{hash}`). On admin create/update/deactivate, `INCR fzptl:services:version` invalidates all cached pages in O(1). If Redis is disabled or unreachable, requests degrade gracefully to PostgreSQL. |
| **Scaling for higher traffic** | Stateless API nodes scale horizontally behind a load balancer; PostgreSQL scales via PgBouncer connection pooling and read replicas for catalog browsing; async email/SMS notifications offload to background workers (Celery/ARQ). |
