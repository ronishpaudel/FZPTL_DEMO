# AGENTS.md — Service Booking & Order Management System (FZPTL)

> **Canonical Source of Truth** for all AI coding assistants (Gemini, Claude Code, Codex, Cursor, Copilot, etc.) working on this repository.
> All model-specific rule files (`CLAUDE.md`, `GEMINI.md`, `.cursorrules`) inherit from this document.

---

## 1. Project Overview
- **Company / Assessment**: Fourteen Zones Technology PL — Full-Stack Developer Technical Assessment
- **Goal**: Build a production-grade **Service Booking & Order Management System** where:
  - **Customers** browse, search, and filter services; view details; create bookings with date/time & notes; view personal booking history; and cancel eligible bookings.
  - **Admins** manage services (create, update, deactivate/delete, pricing & availability), oversee all customer bookings (filter by status/date, view details, transition statuses), and list users.
- **Submission Deadline**: December 3, 2026 at 1:00 PM.
- **Core Principle**: Clean architecture, rock-solid business logic, strong security/RBAC, zero N+1 queries, and code that the candidate can confidently explain and modify live in a 30–45 min follow-up technical interview.

---

## 2. Tech Stack (Strict)
| Layer | Stack |
|---|---|
| **Backend** | Python 3.11+, FastAPI, **SQLAlchemy 2.0 SYNC with `psycopg[binary]` (v3)** — DECIDED: sync is simpler to explain/test and avoids async lazy-load pitfalls; do not mix async in. Alembic, Pydantic v2, `pydantic-settings` |
| **Database** | PostgreSQL 16 |
| **Auth** | **PyJWT** + **`argon2-cffi`** for password hashing (DECIDED: avoid `passlib` — broken with modern `bcrypt`), RBAC (`CUSTOMER`, `ADMIN`) |
| **Frontend** | React 19 + Vite, React Router v7, TypeScript (strict), Tailwind CSS |
| **Caching (Bonus)** | Redis (optional, graceful degradation if unavailable) |
| **DevOps** | Docker & Docker Compose, Git with clean conventional commits |
| **Testing** | `pytest` + `httpx` (`TestClient` / `AsyncClient`) for backend |

---

## 3. Repository Layout
```text
FZPTL/
├── AGENTS.md              # Canonical rules for all AI agents
├── CLAUDE.md              # Claude Code specific instructions
├── GEMINI.md              # Gemini / Antigravity specific instructions
├── .cursorrules           # Cursor IDE rules
├── .env.example           # Root environment variables template
├── .gitignore
├── docker-compose.yml     # PostgreSQL + Redis (optional) + Backend + Frontend
├── README.md              # Setup, architecture, ER diagram, demo credentials, API docs
├── backend/
│   ├── AGENTS.md          # Backend-specific rules
│   ├── app/
│   │   ├── api/v1/        # FastAPI routers & dependencies
│   │   ├── core/          # Config, security, logging, exceptions
│   │   ├── db/            # Engine, session, Base, seed script
│   │   ├── models/        # SQLAlchemy ORM models (User, Service, Booking)
│   │   ├── schemas/       # Pydantic v2 request/response DTOs
│   │   ├── repositories/  # DB data-access layer (no business rules here)
│   │   └── services/      # Business logic, state machine, transactions
│   ├── alembic/           # Database migrations
│   └── tests/             # Pytest unit & integration tests
├── frontend/
│   ├── AGENTS.md          # Frontend-specific rules
│   └── src/
│       ├── pages/         # Page views (auth/, customer/, admin/)
│       ├── routes/        # React Router config & ProtectedRoute guard
│       ├── context/       # AuthContext provider
│       ├── components/    # Reusable UI, layout, form components
│       ├── hooks/         # Custom React hooks
│       ├── lib/           # Typed API client, auth helpers, formatters
│       └── types/         # Shared TypeScript interfaces matching backend schemas
└── docs/
    ├── er-diagram.md      # Mermaid ER diagram & relationship notes
    ├── architecture.md    # Key technical decisions & interview talking points
    └── screenshots/       # Completed UI screenshots for submission
```

---

## 4. Non-Negotiable Domain & Business Rules

### 4.1 Roles & Authorization (RBAC)
- Roles: `CUSTOMER`, `ADMIN` (stored as an Enum on `users.role`).
- Public registration **always** creates a `CUSTOMER` account. Never allow clients to self-assign `ADMIN` via `/auth/register`.
- Admin accounts are seeded via CLI/seed script or database migration.
- Customers can **only** view and cancel **their own** bookings (`booking.customer_id == current_user.id`). Returning `403 Forbidden` (or `404` when hiding existence — be consistent and document the choice; `403` for authenticated ownership mismatch on explicit resource access is clear for this assessment).
- Only `ADMIN` can:
  - Create, update, delete/deactivate services
  - View all bookings across all users
  - Transition booking status to `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, or admin-`CANCELLED`
  - List all users (`GET /api/v1/users`)

### 4.2 Booking Status State Machine (CRITICAL — 15 Marks)
Valid statuses: `PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`.

Allowed transitions:
```text
PENDING      -> CONFIRMED | CANCELLED
CONFIRMED    -> IN_PROGRESS | CANCELLED
IN_PROGRESS  -> COMPLETED
COMPLETED    -> (terminal — cannot be reopened)
CANCELLED    -> (terminal — cannot be reopened)
```
- **Customer cancellation rule**: A customer may cancel their own booking **only** when status is `PENDING` or `CONFIRMED` (never `IN_PROGRESS`, `COMPLETED`, or already `CANCELLED`).
- **Admin transition rule**: Must validate against the transition table above. Any invalid transition returns `400 Bad Request` or `409 Conflict` with a clear, structured error message.
- **Service availability check**: A customer cannot book a service that is inactive (`is_active = False`) or unavailable (`is_available = False`), nor book a date/time in the past.
- **Concurrency safety**: Prevent double-booking the same service for the exact same time slot (or overlapping slot) using database-level row locking (`SELECT ... FOR UPDATE`) and/or a partial unique index on `(service_id, scheduled_at) WHERE status NOT IN ('CANCELLED')`.

### 4.2b Locked Design Decisions (do not re-litigate)
- **Access control**: every endpoint except `/auth/register`, `/auth/login`, `/health` requires a valid JWT. Customers see only `is_active=True` services; admins see all.
- **Ownership mismatch** returns `403`. Terminal booking states (`COMPLETED`, `CANCELLED`) are never reopened (no admin reopen process; documented as a deliberate choice).
- **Slot conflict**: slots overlap if `[scheduled_at, scheduled_at + duration)` intersects another non-cancelled booking of the same service. Enforced by locking the service row (`SELECT ... FOR UPDATE`) inside the booking transaction, then running the overlap check; the partial unique index on `(service_id, scheduled_at)` is the final safety net.
- **Timestamps**: all `scheduled_at` values are timezone-aware, stored/compared in UTC; frontend sends ISO-8601.
- **Token storage**: access token in `localStorage` (trade-off documented in `docs/architecture.md`); refresh tokens are OPTIONAL bonus, built last.
- **Money**: `Numeric(10,2)`; `bookings.total_price` snapshots the service price at booking time.
- **Validation errors** (FastAPI 422) are also wrapped in the standard error envelope.

### 4.3 API Contract Standards
- Base prefix: `/api/v1`
- Consistent error response format across all exceptions:
  ```json
  {
    "error": {
      "code": "INVALID_STATUS_TRANSITION",
      "message": "Cannot transition booking from COMPLETED to PENDING.",
      "details": null
    }
  }
  ```
- Consistent paginated list response format:
  ```json
  {
    "items": [],
    "total": 42,
    "page": 1,
    "page_size": 10,
    "total_pages": 5
  }
  ```
- Proper HTTP status codes: `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `422 Unprocessable Entity`, `500 Internal Server Error`.

---

## 5. Engineering & Collaboration Rules for All Agents
1. **Read before editing**: Always inspect existing files before modifying them. Follow the established layered architecture (`router -> service -> repository -> model`).
2. **No secrets in code**: All secrets (`SECRET_KEY`, `DATABASE_URL`, `REDIS_URL`) come from environment variables via `.env` (gitignored) and are documented in `.env.example`.
3. **No N+1 queries**: Always eager-load relationships (`selectinload` / `joinedload`) when serializing bookings with `service` and `customer`.
4. **Type safety everywhere**: Full Python type hints on backend; strict TypeScript with zero `any` on frontend.
5. **Verify every change**:
   - Backend changes: run `pytest` and verify Alembic migrations apply cleanly.
   - Frontend changes: run `npm run build` (or `tsc --noEmit` + `npm run lint`) to catch type/build errors early.
6. **Keep code explainable**: Avoid over-engineering or obscure magic. Write clean, idiomatic code that is easy to walk through in a technical interview.
7. **Git discipline**: Make small, logical commits using Conventional Commits (`feat(be): ...`, `feat(fe): ...`, `fix(be): ...`, `test(be): ...`, `docs: ...`). Never commit `.env`, `node_modules`, `__pycache__`, or `.venv`.
