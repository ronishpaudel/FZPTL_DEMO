# Database Schema & Entity-Relationship Design

This document describes the PostgreSQL relational schema for the **Service Booking & Order Management System (FZPTL)**, along with constraints, indexes, and the exact reasoning behind each design choice (for both code review and technical interview discussion).

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : "places (customer_id)"
    SERVICES ||--o{ BOOKINGS : "booked_for (service_id)"

    USERS {
        uuid id PK
        varchar(255) email UK "NOT NULL, unique, indexed"
        varchar(120) full_name "NOT NULL"
        varchar(255) hashed_password "NOT NULL (Argon2id)"
        user_role role "ENUM(CUSTOMER, ADMIN), default CUSTOMER"
        boolean is_active "NOT NULL, default true"
        timestamptz created_at "NOT NULL, server_default now()"
        timestamptz updated_at "NOT NULL, onupdate now()"
    }

    SERVICES {
        uuid id PK
        varchar(150) name "NOT NULL, indexed"
        text description "NOT NULL"
        varchar(80) category "NOT NULL, indexed"
        numeric_10_2 price "NOT NULL, CHECK price >= 0"
        integer duration_minutes "NOT NULL, CHECK duration_minutes > 0"
        boolean is_available "NOT NULL, default true"
        boolean is_active "NOT NULL, default true (soft-delete)"
        timestamptz created_at "NOT NULL, server_default now()"
        timestamptz updated_at "NOT NULL, onupdate now()"
    }

    BOOKINGS {
        uuid id PK
        uuid customer_id FK "NOT NULL -> users.id (RESTRICT)"
        uuid service_id FK "NOT NULL -> services.id (RESTRICT)"
        timestamptz scheduled_at "NOT NULL (stored in UTC)"
        booking_status status "ENUM(PENDING, CONFIRMED, IN_PROGRESS, COMPLETED, CANCELLED)"
        numeric_10_2 total_price "NOT NULL, CHECK total_price >= 0 (price snapshot)"
        text notes "NULLABLE (customer instructions)"
        text cancellation_reason "NULLABLE"
        timestamptz created_at "NOT NULL, server_default now()"
        timestamptz updated_at "NOT NULL, onupdate now()"
    }
```

---

## 2. Table Breakdown & Design Decisions

### `users`
| Column | Type | Constraints / Notes |
|---|---|---|
| `id` | `UUID` | Primary key (`uuid4`). Prevents sequential ID enumeration in APIs. |
| `email` | `VARCHAR(255)` | `NOT NULL`, `UNIQUE`, B-tree index. Normalized to lowercase before save/lookup. |
| `full_name` | `VARCHAR(120)` | `NOT NULL`. |
| `hashed_password` | `VARCHAR(255)` | `NOT NULL`. Hashed with **Argon2id** (`argon2-cffi`). Never returned in any API DTO. |
| `role` | `ENUM` (`user_role`) | `CUSTOMER` or `ADMIN`. Public registration always forces `CUSTOMER`. |
| `is_active` | `BOOLEAN` | Default `TRUE`. Allows disabling accounts without breaking booking history. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | Timezone-aware UTC timestamps managed automatically via `TimestampMixin`. |

### `services`
| Column | Type | Constraints / Notes |
|---|---|---|
| `id` | `UUID` | Primary key (`uuid4`). |
| `name` | `VARCHAR(150)` | `NOT NULL`, indexed for search/sort. |
| `description` | `TEXT` | `NOT NULL`. |
| `category` | `VARCHAR(80)` | `NOT NULL`, indexed for filtering (e.g., `Cleaning`, `Plumbing`, `IT Support`). |
| `price` | `NUMERIC(10, 2)` | `NOT NULL`, `CHECK (price >= 0)`. Fixed-point decimal avoids floating-point rounding bugs. |
| `duration_minutes` | `INTEGER` | `NOT NULL`, `CHECK (duration_minutes > 0)`. Used to calculate slot end time `[scheduled_at, scheduled_at + duration)`. |
| `is_available` | `BOOLEAN` | Default `TRUE`. Temporary availability toggle (service stays visible, cannot be booked). |
| `is_active` | `BOOLEAN` | Default `TRUE`. Soft-delete flag: deleting a service sets `is_active = FALSE` so historical bookings stay intact. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | UTC audit timestamps. |

### `bookings`
| Column | Type | Constraints / Notes |
|---|---|---|
| `id` | `UUID` | Primary key (`uuid4`). |
| `customer_id` | `UUID` | `FK -> users.id` (`ON DELETE RESTRICT`), indexed. |
| `service_id` | `UUID` | `FK -> services.id` (`ON DELETE RESTRICT`), indexed. |
| `scheduled_at` | `TIMESTAMPTZ` | `NOT NULL`, indexed. Stored/compared in UTC; frontend sends ISO-8601. |
| `status` | `ENUM` (`booking_status`) | `PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`. Default `PENDING`. |
| `total_price` | `NUMERIC(10, 2)` | `NOT NULL`, `CHECK (total_price >= 0)`. **Price snapshot** copied from `services.price` at booking time so future service price edits do not rewrite historical order totals. |
| `notes` | `TEXT` | Optional customer instructions/address/details. |
| `cancellation_reason` | `TEXT` | Optional reason recorded when customer or admin cancels. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | UTC audit timestamps. |

---

## 3. Indexes & Data Integrity Rules

1. **Partial Unique Index (Double-Booking Safety Net)**:
   ```sql
   CREATE UNIQUE INDEX uq_bookings_active_service_slot
   ON bookings (service_id, scheduled_at)
   WHERE status <> 'CANCELLED';
   ```
   - Guarantees at the PostgreSQL level that two active bookings can never share the exact same `(service_id, scheduled_at)`.
   - Because it excludes `CANCELLED` rows, if a customer cancels a slot, another customer can immediately book that same time slot.
2. **Composite Query Indexes**:
   - `ix_bookings_customer_created (customer_id, created_at DESC)` — fast "My Bookings" pagination.
   - `ix_bookings_status_scheduled (status, scheduled_at)` — fast Admin filtering by status and date range.
3. **Why `ON DELETE RESTRICT` + Soft Delete?**
   - Hard-deleting a service or user that has bookings would either orphan orders or wipe financial/order history. Soft-deleting (`is_active = FALSE`) preserves full auditability while hiding retired services from customers.
