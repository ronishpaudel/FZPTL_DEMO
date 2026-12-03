# Service Booking & Order Management System (FZPTL)

Full-stack **Service Booking & Order Management System** built with **FastAPI**, **SQLAlchemy 2.0**, **PostgreSQL 16**, **Alembic**, and **React 19 + TypeScript + Tailwind CSS**.

Customers can browse, search, and filter available services, reserve non-overlapping time slots, view booking history, and cancel eligible bookings. Administrators manage service inventory/pricing/availability, view registered users, filter all customer bookings, and advance bookings through a validated state machine.

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Repository Structure](#repository-structure)
3. [Database Schema & ER Diagram](#database-schema--er-diagram)
4. [Architecture & Key Technical Decisions](#architecture--key-technical-decisions)
5. [Local Setup Instructions](#local-setup-instructions)
6. [Docker Compose Setup](#docker-compose-setup)
7. [Environment Variables](#environment-variables)
8. [Demo Credentials](#demo-credentials)
9. [API Endpoints & Documentation](#api-endpoints--documentation)
10. [Testing & Verification](#testing--verification)
11. [Deployment Guide (Render + Vercel)](#deployment-guide-render--vercel)
12. [Screenshots & Demo Video](#screenshots--demo-video)

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | Python 3.12, FastAPI, SQLAlchemy 2.0 (sync with `psycopg[binary]`), Alembic, Pydantic v2, `pydantic-settings` |
| **Auth & Security** | `PyJWT` (HS256 JWT tokens), `argon2-cffi` (Argon2id password hashing), Role-Based Access Control (`CUSTOMER`, `ADMIN`) |
| **Database** | PostgreSQL 16 |
| **Caching (Optional)** | Redis 7 (versioned query caching with graceful fallback) |
| **Frontend** | React 19, Vite, React Router v7, TypeScript (`strict: true`), Tailwind CSS v4, Lucide Icons |
| **Testing** | `pytest`, FastAPI `TestClient`, `httpx`, TypeScript compiler (`tsc --noEmit`) |
| **Containers** | Docker & Docker Compose |

---

## Repository Structure

```text
FZPTL/
├── backend/
│   ├── alembic/                 # Database migrations
│   ├── app/
│   │   ├── api/v1/              # FastAPI routers, endpoints & RBAC dependencies
│   │   ├── core/                # Settings, Argon2/JWT security, Redis cache, logging, exceptions
│   │   ├── db/                  # SQLAlchemy Base, session factory, idempotent seed script
│   │   ├── models/              # ORM models (User, Service, Booking, enums)
│   │   ├── repositories/        # Data-access queries, eager loading, row locks
│   │   ├── schemas/             # Pydantic v2 request/response DTOs
│   │   └── services/            # Business rules, overlap checks, booking state machine
│   ├── tests/                   # Pytest unit & integration tests (25 test cases)
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/          # Reusable UI primitives, landing showcase, service covers & layouts
│   │   ├── context/             # AuthContext provider
│   │   ├── hooks/               # useAuth hook
│   │   ├── lib/                 # Typed API client, storage, formatters
│   │   ├── pages/               # Landing, Auth, Customer & Admin pages
│   │   ├── routes/              # ProtectedRoute & PublicOnlyRoute guards
│   │   └── types/               # TypeScript contracts matching backend schemas
│   ├── Dockerfile
│   ├── nginx.conf               # SPA fallback config for Docker Nginx
│   ├── vercel.json              # SPA rewrite config for Vercel
│   └── package.json
├── docs/
│   ├── architecture.md          # Logical architecture, concurrency, scaling & error model
│   ├── er-diagram.md            # Mermaid ER diagram & constraints breakdown
│   ├── demo-and-interview-guide.md
│   └── screenshots/
├── docker-compose.yml
├── render.yaml
├── .env.example
└── README.md
```

---

## Database Schema & ER Diagram

Three normalized tables (`users`, `services`, `bookings`) with UUID primary keys, `CHECK` constraints, `TIMESTAMPTZ` UTC timestamps, `ON DELETE RESTRICT` foreign keys, and a PostgreSQL partial unique index preventing double-bookings on active slots.

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : "places (customer_id)"
    SERVICES ||--o{ BOOKINGS : "booked_for (service_id)"

    USERS {
        uuid id PK
        varchar email UK
        varchar full_name
        varchar hashed_password
        user_role role
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    SERVICES {
        uuid id PK
        varchar name
        text description
        varchar category
        numeric price
        integer duration_minutes
        boolean is_available
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    BOOKINGS {
        uuid id PK
        uuid customer_id FK
        uuid service_id FK
        timestamptz scheduled_at
        booking_status status
        numeric total_price
        text notes
        text cancellation_reason
        timestamptz created_at
        timestamptz updated_at
    }
```

See [docs/er-diagram.md](docs/er-diagram.md) for full column definitions, constraints, and index explanations.

---

## Architecture & Key Technical Decisions

1. **Layered Backend (`Endpoints -> Services -> Repositories -> Models`)**:
   - Route handlers contain zero SQL queries and zero business logic.
   - Repositories isolate SQLAlchemy 2.0 `select(...)` statements, pagination, filtering, and eager loading (`joinedload`) to guarantee **zero N+1 queries**.
2. **Booking State Machine**:
   - `PENDING -> CONFIRMED | CANCELLED`
   - `CONFIRMED -> IN_PROGRESS | CANCELLED`
   - `IN_PROGRESS -> COMPLETED`
   - `COMPLETED` and `CANCELLED` are terminal states.
   - Customers may cancel only their own bookings (`403` on ownership mismatch) and only while `PENDING` or `CONFIRMED`.
3. **Concurrency & Overlap Protection**:
   - Creating a booking locks the target `services` row (`SELECT ... FOR UPDATE`), checks duration-based overlap against `[scheduled_at, scheduled_at + duration_minutes)`, snapshots `total_price`, and falls back to PostgreSQL partial unique index `uq_bookings_active_service_slot` (`409 Conflict` on race condition).
4. **Centralized Error Envelope**:
   - All domain errors, HTTP errors, Pydantic `422` validation errors, and `500` errors return:
     ```json
     {
       "error": {
         "code": "INVALID_STATUS_TRANSITION",
         "message": "Cannot transition booking from COMPLETED to PENDING.",
         "details": null
       }
     }
     ```
5. **Security Choices**:
   - `argon2-cffi` (Argon2id) instead of `passlib` for reliable modern Python 3.12 compatibility.
   - Public `/api/v1/auth/register` always assigns `CUSTOMER`; admin promotion cannot be requested from the client.

For diagrams and interview deep-dive notes, see [docs/architecture.md](docs/architecture.md).

---

## Local Setup Instructions

### Prerequisites
- Python 3.11+ (tested on Python 3.12)
- Node.js 20+ & npm
- PostgreSQL 16 running locally (with one empty database created, e.g. `fzptl_booking`)

### 1. Configure Environment Files
Copy [.env.example](.env.example) to `.env` in the project root (`FZPTL/.env`) and update `DATABASE_URL` with your local PostgreSQL password and database name:
```env
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/fzptl_booking
JWT_SECRET_KEY=replace-with-a-strong-32-char-random-secret
```
Create `frontend/.env.local` from [frontend/.env.example](frontend/.env.example):
```env
VITE_API_URL=http://localhost:8000/api/v1
```

### Quick Start CLI (Windows)
From the project root (`FZPTL`), start **both Backend and Frontend together** with one command:
```powershell
.\fzptl run dev   # or `fzptl run dev` if installed in PATH
```
Other available commands:
```powershell
fzptl run backend   # Start FastAPI Backend only (:8000)
fzptl run frontend  # Start React Vite Frontend only (:5173)
fzptl migrate       # Run Alembic migrations (upgrade head)
fzptl seed          # Seed demo accounts & sample services
fzptl test          # Run backend pytest + frontend typecheck & build
```

### 2. Backend Setup, Migration & Seed
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# Apply Alembic migrations to PostgreSQL
alembic upgrade head

# Seed Demo Admin, Demo Customer, and 8 sample services (idempotent)
python -m app.db.seed

# Start FastAPI server
uvicorn app.main:app --reload --port 8000
```
API Swagger docs will be available at: `http://localhost:8000/docs`

### 3. Frontend Setup
In a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open the app at `http://localhost:5173`.

---

## Docker Compose Setup

To run PostgreSQL, Redis, FastAPI Backend (auto-migrating on startup), and React Frontend (Nginx) together:

```powershell
cp .env.example .env
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API & Swagger: `http://localhost:8000/docs`
- To seed demo data inside the running container:
  ```powershell
  docker compose exec backend python -m app.db.seed
  ```

---

## Environment Variables

| Variable | Location | Description | Default |
|---|---|---|---|
| `DATABASE_URL` | Root `.env` | PostgreSQL connection URI (`postgresql+psycopg://...`) | `postgresql+psycopg://postgres:postgres@localhost:5432/fzptl_booking` |
| `JWT_SECRET_KEY` | Root `.env` | Secret key for HS256 JWT signing | dev placeholder (change in prod) |
| `JWT_ALGORITHM` | Root `.env` | JWT signing algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Root `.env` | JWT expiry in minutes | `60` |
| `CORS_ORIGINS` | Root `.env` | Comma-separated allowed browser origins | `http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000` |
| `REDIS_ENABLED` | Root `.env` | Enable Redis caching for service listings | `false` |
| `REDIS_URL` | Root `.env` | Redis connection URL | `redis://localhost:6379/0` |
| `SEED_ADMIN_EMAIL` | Root `.env` | Seeded admin email | `admin@fzptl.com` |
| `SEED_ADMIN_PASSWORD` | Root `.env` | Seeded admin password | `Admin@12345` |
| `VITE_API_URL` | `frontend/.env.local` | Backend base URL including `/api/v1` | `http://localhost:8000/api/v1` |

---

## Demo Credentials

Seeded via `python -m app.db.seed` (and available as quick-fill buttons on `/login`):

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@fzptl.com` | `Admin@12345` |
| **Customer** | `customer@fzptl.com` | `Customer@12345` |

---

## API Endpoints & Documentation

Interactive OpenAPI docs: **`GET /docs`** (Swagger) and **`GET /redoc`**. Base prefix: `/api/v1`.

| Module | Method & Path | Access | Description |
|---|---|---|---|
| **Health** | `GET /health` | Public | Health check |
| **Auth** | `POST /auth/register` | Public | Register new `CUSTOMER` account |
| **Auth** | `POST /auth/login` | Public | Authenticate and receive JWT |
| **Auth** | `GET /auth/me` | Authenticated | Get current user profile |
| **Services** | `GET /services` | Authenticated | List services (search, filter, sort, paginate) |
| **Services** | `GET /services/categories` | Authenticated | Distinct service categories |
| **Services** | `GET /services/{id}` | Authenticated | Get service details |
| **Services** | `POST /services` | Admin | Create service |
| **Services** | `PATCH /services/{id}` | Admin | Update service, price, or availability |
| **Services** | `DELETE /services/{id}` | Admin | Soft-delete / deactivate service |
| **Bookings** | `POST /bookings` | Authenticated | Create booking (slot lock + price snapshot) |
| **Bookings** | `GET /bookings/me` | Authenticated | Paginated personal booking history |
| **Bookings** | `GET /bookings/me/stats` | Authenticated | Customer booking status counts |
| **Bookings** | `GET /bookings/{id}` | Owner or Admin | View booking details (`403` otherwise) |
| **Bookings** | `PATCH /bookings/{id}/cancel` | Owner | Cancel `PENDING` or `CONFIRMED` booking |
| **Admin** | `GET /admin/bookings` | Admin | Filter all bookings by status, date, service, customer |
| **Admin** | `PATCH /admin/bookings/{id}/status` | Admin | Transition booking status per state machine |
| **Admin** | `GET /admin/stats` | Admin | Admin KPIs & completed revenue |
| **Users** | `GET /users` | Admin | Paginated, searchable, role-filtered user list |

---

## Testing & Verification

### Backend (`pytest`)
```powershell
cd backend
.\.venv\Scripts\pytest.exe
```
Covers 25 automated tests across:
- Auth registration, role-escalation guard, duplicate email (`409`), login, login rate-limiting (`429`), JWT expiration/tampering (`401`), inactive accounts (`403`)
- RBAC enforcement on admin routes & booking ownership (`403`)
- Service CRUD, soft-delete, search/filter/sort/pagination, category visibility
- Booking overlap prevention (`409`), cancelled slot rebooking, past-date rejection (`400`), price snapshotting
- Complete booking state machine transitions & terminal-state locks
- Idempotent seed script & Redis unavailable graceful degradation

### Frontend (`TypeScript + Vite`)
```powershell
cd frontend
npm run typecheck
npm run build
```

---

## Deployment Guide (Render + Vercel)

1. **Backend & PostgreSQL on Render** (using [render.yaml](render.yaml)):
   - Push this repository to GitHub.
   - In Render, click **New + -> Blueprint** and select your repo (or create a PostgreSQL DB + Web Service with root dir `backend`, build `pip install -r requirements.txt`, start `alembic upgrade head && python -m app.db.seed && uvicorn app.main:app --host 0.0.0.0 --port $PORT`).
   - Note: `backend/app/core/config.py` automatically normalizes `postgres://` / `postgresql://` URLs to `postgresql+psycopg://`.
   - Set `CORS_ORIGINS` to your deployed Vercel URL (e.g., `https://fzptl-booking.vercel.app`).
2. **Frontend on Vercel**:
   - Import the repo in Vercel, set **Root Directory** to `frontend`, framework preset **Vite**.
   - Add environment variable `VITE_API_URL=https://<your-render-api>.onrender.com/api/v1`.
   - [frontend/vercel.json](frontend/vercel.json) handles client-side route rewrites automatically.

---

## Screenshots & Demo Video

- **Demo Video Link**: https://drive.google.com/file/d/1tOMoYOLLTZl_F_OWI4hV-hF4YDHPKIBB/view?usp=sharing

### Application Screenshots

| Landing Page (`/`) | Login & Demo Quick-Fill (`/login`) |
|---|---|
| ![Landing Page](docs/screenshots/01-landing.png) | ![Login Page](docs/screenshots/02-login.png) |

| Service Catalog (`/services`) | Create Booking & Order Summary (`/bookings/new`) |
|---|---|
| ![Service Catalog](docs/screenshots/03-customer-services.png) | ![Create Booking](docs/screenshots/04-create-booking.png) |

| Customer Booking History (`/bookings`) | Admin Overview & User Directory (`/admin`) |
|---|---|
| ![Customer Bookings](docs/screenshots/05-my-bookings.png) | ![Admin Dashboard](docs/screenshots/06-admin-dashboard.png) |

| Admin Booking Status Workflow (`/admin/bookings`) | FastAPI Swagger UI (`/docs`) |
|---|---|
| ![Admin Bookings](docs/screenshots/07-admin-bookings.png) | ![FastAPI Swagger Docs](docs/screenshots/08-swagger-docs.png) |
