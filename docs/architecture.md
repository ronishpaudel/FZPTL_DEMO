# Logical System Architecture & Technical Decisions

This guide explains **how every piece of the system works together** — designed both as engineering documentation and as a walkthrough reference for the technical interview.

---

## 1. High-Level System Architecture

```mermaid
flowchart LR
    Browser["React + Vite SPA (TypeScript + Tailwind)"]
    API["FastAPI Backend (/api/v1)"]
    Auth["JWT + RBAC Layer (PyJWT + Argon2id)"]
    Services["Business Logic Layer (Services & State Machine)"]
    Repos["Repository Layer (SQLAlchemy 2.0 Sync)"]
    DB[("PostgreSQL 16")]
    Redis[("Redis Cache (Optional)")]

    Browser -- "HTTPS JSON + Bearer JWT" --> API
    API --> Auth
    Auth --> Services
    Services --> Repos
    Services -. "Read/Invalidate Service List" .-> Redis
    Repos -- "psycopg3 + Row Locks" --> DB
```

### Strict 4-Layer Backend Pattern
1. **API Endpoints (`app/api/v1/endpoints/`)**:
   - Parses HTTP path/query/body using Pydantic v2 schemas.
   - Enforces auth/role dependencies (`get_current_user`, `require_admin`).
   - Calls a single Service method and returns a Pydantic response DTO.
   - *Contains zero SQL queries and zero business rules.*
2. **Service Layer (`app/services/`)**:
   - Owns all business rules: RBAC ownership checks, booking status state machine, slot overlap validation, price snapshotting, and DB transaction commits/rollbacks.
3. **Repository Layer (`app/repositories/`)**:
   - Encapsulates SQLAlchemy 2.0 `select(...)` queries, pagination, sorting, filtering, row locking (`with_for_update()`), and eager loading (`joinedload` / `selectinload`).
   - *Contains zero HTTP concepts and zero business rules.*
4. **Models & Schemas (`app/models/`, `app/schemas/`)**:
   - ORM models represent PostgreSQL tables and constraints.
   - Pydantic schemas define strict API input/output contracts (never exposing `hashed_password`).

---

## 2. Authentication & RBAC Flow

```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant FE as React SPA
    participant BE as FastAPI
    participant DB as PostgreSQL

    U->>FE: Submits Login (email + password)
    FE->>BE: POST /api/v1/auth/login
    BE->>DB: Fetch user by normalized email
    BE->>BE: Verify Argon2id hash
    BE->>BE: Sign JWT (sub=user.id, role=user.role, exp=now+60m)
    BE-->>FE: 200 OK { access_token, token_type, user }
    FE->>FE: Store token & hydrate AuthContext

    U->>FE: Opens /admin/bookings
    FE->>FE: ProtectedRoute checks user.role === "ADMIN"
    FE->>BE: GET /api/v1/admin/bookings (Authorization: Bearer <jwt>)
    BE->>BE: Decode & validate JWT signature + exp
    BE->>DB: Load active user & verify role == ADMIN
    BE-->>FE: 200 OK (or 401 if invalid/expired, 403 if CUSTOMER)
```

### Key Security Rules
- **No self-escalation**: `POST /api/v1/auth/register` ignores any role field and always creates `role = CUSTOMER`. Admins are created only via seed script or direct DB operation.
- **Ownership enforcement**: On `GET /api/v1/bookings/{id}` and `PATCH /api/v1/bookings/{id}/cancel`, the service layer checks `booking.customer_id == current_user.id` (unless the user is `ADMIN` for reading details). Mismatches return `403 Forbidden`.
- **Token storage trade-off**: Access tokens are stored in `localStorage` for clean SPA simplicity across origins during local dev and separate frontend/backend deployments (Vercel + Render). In a higher-security production deployment on a shared root domain, migrating to `HttpOnly; Secure; SameSite=Lax` cookies with CSRF protection eliminates XSS token theft.

---

## 3. Booking Lifecycle & State Machine

```mermaid
stateDiagram-v2
    [*] --> PENDING : Customer creates booking
    PENDING --> CONFIRMED : Admin confirms
    PENDING --> CANCELLED : Customer or Admin cancels
    CONFIRMED --> IN_PROGRESS : Admin starts service
    CONFIRMED --> CANCELLED : Customer or Admin cancels
    IN_PROGRESS --> COMPLETED : Admin completes service
    COMPLETED --> [*] : Terminal (locked)
    CANCELLED --> [*] : Terminal (locked)
```

### Transition Rules Enforced in `BookingService`
```python
ALLOWED_TRANSITIONS: dict[BookingStatus, set[BookingStatus]] = {
    BookingStatus.PENDING: {BookingStatus.CONFIRMED, BookingStatus.CANCELLED},
    BookingStatus.CONFIRMED: {BookingStatus.IN_PROGRESS, BookingStatus.CANCELLED},
    BookingStatus.IN_PROGRESS: {BookingStatus.COMPLETED},
    BookingStatus.COMPLETED: set(),
    BookingStatus.CANCELLED: set(),
}
```
- **Customer cancellation**: Allowed **only** if `booking.customer_id == current_user.id` AND `booking.status in {PENDING, CONFIRMED}`.
- **Admin updates**: Validated against `ALLOWED_TRANSITIONS`. Any illegal transition (e.g., `PENDING -> COMPLETED`, `COMPLETED -> PENDING`, `CANCELLED -> CONFIRMED`) raises `InvalidTransitionError` (`409 Conflict`).
- **Terminal states**: `COMPLETED` and `CANCELLED` are intentionally immutable so order history and billing snapshots stay auditable.

---

## 4. Handling Concurrent Booking Requests (Double-Booking Prevention)

When two customers try to book the same service at overlapping times simultaneously:

1. **Begin DB Transaction** inside `BookingService.create_booking`.
2. **Row-Level Lock on Service**: Execute `SELECT ... FROM services WHERE id = :service_id FOR UPDATE`.
   - Transaction B waits until Transaction A commits or rolls back.
   - This serializes booking writes *only for that specific service* without locking unrelated services.
3. **Validate Business Rules**:
   - Service exists, `is_active == True`, `is_available == True`.
   - `scheduled_at > now(UTC)` (cannot book in the past).
4. **Duration-Based Overlap Check**:
   - New booking occupies `[new_start, new_start + service.duration_minutes)`.
   - Query existing non-cancelled bookings for `service_id` where:
     `existing_start < new_end AND (existing_start + duration) > new_start`.
   - If any overlapping booking exists, raise `ConflictError` (`409 Conflict`).
5. **Insert & Commit**:
   - Snapshot `total_price = service.price`.
   - The PostgreSQL partial unique index `uq_bookings_active_service_slot` acts as a final database-level safety net; any `IntegrityError` is caught and mapped to `409 Conflict`.

---

## 5. Error Handling & Performance Strategy

### Centralized Error Envelope
Every error — custom domain exceptions (`NotFoundError`, `ForbiddenError`, `ConflictError`, `UnauthorizedError`), FastAPI `HTTPException`, Pydantic `422` validation errors, and unexpected `500` errors — returns one predictable JSON shape:
```json
{
  "error": {
    "code": "INVALID_STATUS_TRANSITION",
    "message": "Cannot transition booking from COMPLETED to PENDING.",
    "details": null
  }
}
```

### Performance & Scalability Talking Points
- **Zero N+1 Queries**: Booking list/detail queries always eager-load `Booking.service` and `Booking.customer` with `joinedload()`.
- **Pagination Everywhere**: All list endpoints enforce bounded `page` and `page_size` (max 100) and return `{ items, total, page, page_size, total_pages }`.
- **Redis Caching (Bonus)**: `GET /api/v1/services` is read-heavy and changes rarely. Caching serialized paginated results by query-hash key with a short TTL (e.g., 60s) and invalidating via key prefix / version bump on Admin service mutations cuts DB load dramatically while degrading gracefully if Redis is disabled or unreachable.
- **Scaling Horizontally**:
  - FastAPI + React are completely stateless (JWT auth needs no server-side session store), so multiple backend containers can run behind a load balancer.
  - Use PgBouncer / SQLAlchemy connection pooling for PostgreSQL, read replicas for catalog browsing, and background workers (Celery / ARQ / Dramatiq) for booking confirmation emails and reminders.
