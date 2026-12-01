# backend/AGENTS.md — Backend Rules (FastAPI + SQLAlchemy + PostgreSQL)

Inherits all rules from [../AGENTS.md](../AGENTS.md).

## 1. Architecture & Layering
Follow a strict 4-layer structure inside `backend/app/`:
- `api/v1/endpoints/`: HTTP routing, query/path params, dependency injection, status codes. **No raw SQLAlchemy queries or business rules here.**
- `services/`: All business logic, authorization/ownership checks, booking status transition validation, transaction boundaries, and cache invalidation.
- `repositories/`: Focused SQLAlchemy 2.0 queries (`select(...)`), pagination, filtering, sorting, and eager loading (`selectinload` / `joinedload`).
- `models/`: SQLAlchemy 2.0 Declarative ORM models (`Mapped[...]` + `mapped_column(...)`).
- `schemas/`: Pydantic v2 models (`ConfigDict(from_attributes=True)`) split into `Create`, `Update`, `Response`, and `PaginatedResponse`.
- `core/`:
  - `config.py`: `pydantic_settings.BaseSettings` reading from `.env`.
  - `security.py`: Password hashing, JWT creation/verification (access + optional refresh token).
  - `exceptions.py`: Custom domain exceptions (`AppException`, `NotFoundError`, `ForbiddenError`, `ConflictError`, `InvalidTransitionError`) + centralized FastAPI exception handlers.
  - `logging.py`: Structured application logging (request ID / method / path / status / duration).

## 2. Database & Migrations
- Use **SQLAlchemy 2.0** style (`Mapped`, `mapped_column`, `select()`).
- Every model inherits a `TimestampMixin` (`created_at`, `updated_at` with `DateTime(timezone=True)` and `server_default=func.now()`).
- Use **UUID** (or BigInt — pick UUIDv4 for cleaner external API IDs and security against ID enumeration) consistently across all primary keys.
- Required tables & constraints:
  - `users`: `id`, `email` (unique, indexed), `full_name`, `hashed_password`, `role` (Enum: `CUSTOMER`, `ADMIN`), `is_active`, `created_at`, `updated_at`.
  - `services`: `id`, `name`, `description`, `category`, `price` (`Numeric(10, 2)`, check `>= 0`), `duration_minutes` (int, check `> 0`), `is_available` (bool), `is_active` (bool, soft-delete), `created_at`, `updated_at`.
  - `bookings`: `id`, `customer_id` (FK -> `users.id`), `service_id` (FK -> `services.id`), `scheduled_at` (`DateTime(timezone=True)`), `status` (Enum: `PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`), `total_price` (`Numeric(10, 2)` — snapshot of service price at booking time), `notes`, `cancellation_reason`, `created_at`, `updated_at`.
- **Concurrency protection**: Lock the `services` row with `with_for_update()` inside the booking transaction, run the duration-based overlap check (see AGENTS.md §4.2b), then insert. Keep the partial unique index on `bookings(service_id, scheduled_at) WHERE status <> 'CANCELLED'` as the DB-level safety net (catch `IntegrityError` -> `409`). Use `with_for_update()` on the booking row when transitioning status.
- **Sync stack**: `create_engine("postgresql+psycopg://...")`, `Session` dependency via `get_db`, plain `def` endpoints. No `async def` DB access.
- **Migrations**: All schema changes must go through Alembic (`alembic revision --autogenerate -m "..."` and `alembic upgrade head`).

## 3. Required Endpoints (`/api/v1`)
- **Auth**: `POST /auth/register`, `POST /auth/login`, `GET /auth/me` (+ optional `POST /auth/refresh`)
- **Services**: `GET /services` (paginated, search, category, min/max price, availability, sort), `GET /services/{id}`, `POST /services` (Admin), `PATCH /services/{id}` (Admin), `DELETE /services/{id}` (Admin — soft delete/deactivate)
- **Bookings**: `POST /bookings` (Customer), `GET /bookings/me` (Customer paginated/filtered), `GET /bookings/{id}` (Owner or Admin), `PATCH /bookings/{id}/cancel` (Owner — only `PENDING`/`CONFIRMED`)
- **Admin**: `GET /admin/bookings` (paginated, filter by `status`, `date_from`, `date_to`, `service_id`, `customer_id`, sort), `PATCH /admin/bookings/{id}/status` (Admin — validated state machine)
- **Users**: `GET /users` (Admin only, paginated, search/role filter)
- **Health**: `GET /health`

## 4. Testing Requirements (`backend/tests/`)
- Use `pytest` with an isolated test database (or transaction rollback per test).
- Must cover:
  1. Register, login, invalid credentials, expired/invalid JWT, `/auth/me`.
  2. RBAC: Customer denied on Admin endpoints (`403`); Customer denied viewing/cancelling another customer's booking (`403`).
  3. Services CRUD, search/filter/pagination, soft delete/deactivation.
  4. Booking creation (valid, inactive service rejected, past date rejected, duplicate slot conflict `409`).
  5. Booking status state machine: all valid transitions succeed; all invalid transitions (e.g., `PENDING -> COMPLETED`, `COMPLETED -> PENDING`, `CANCELLED -> CONFIRMED`, customer cancelling `IN_PROGRESS`) fail with `400`/`409`.
