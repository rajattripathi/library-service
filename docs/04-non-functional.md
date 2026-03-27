# Non-Functional Design & Project Structure

---

## 1. Observability

### Structured Logging
- All logs emitted as JSON via Python's `logging` module with a JSON formatter.
- Every request logs: method, path, status code, duration, `request_id`.
- Every DB error logs: operation, error type, stack trace (at `ERROR` level).
- Log level controlled via `LOG_LEVEL` env var (default: `INFO`).

### Health Endpoint
```
GET /health
```
Returns `200 OK` if the application is running and the DB is reachable:
```json
{
  "status": "ok",
  "database": "connected",
  "uptime_seconds": 3600
}
```
Returns `503 Service Unavailable` if the DB check fails. Required for Docker health checks and any future K8s readiness probe.

### Request Correlation
- `X-Request-ID` middleware generates a UUID (v4) per incoming request.
- The ID is attached to all log entries for that request.
- The ID is returned in the response headers (`X-Request-ID`).
- Enables end-to-end log tracing without a full distributed tracing system.

---

## 2. Configuration (12-Factor App)

All configuration via environment variables. Never hardcoded.

```env
# Database
DATABASE_URL=postgresql+asyncpg://user:password@localhost:5432/library

# App
LOAN_DURATION_DAYS=14
LOG_LEVEL=INFO
ENVIRONMENT=development   # development | production

# CORS
ALLOWED_ORIGINS=http://localhost:3000

# Connection pool
DB_POOL_SIZE=10
DB_MAX_OVERFLOW=20
```

- `.env.example` committed to the repo with placeholder values.
- `.env` is gitignored.
- Settings loaded via `pydantic-settings` — type-validated at startup, fails fast if required vars are missing.

---

## 3. Validation Rules

| Field | Rule |
|---|---|
| `books.title` | Required, 1–500 chars |
| `books.author` | Required, 1–300 chars |
| `books.isbn` | Optional; if provided, must match ISBN-10 or ISBN-13 regex |
| `books.published_year` | Optional; if provided, integer between 1000–2100 |
| `books.total_copies` | Required, integer ≥ 1, default 1 |
| `members.name` | Required, 1–300 chars |
| `members.email` | Required, valid email format (Pydantic `EmailStr`) |
| `members.phone` | Optional, no strict format |
| `loans.book_id` | Required, must reference existing non-deleted book |
| `loans.member_id` | Required, must reference existing non-deleted member |

All validation happens in Pydantic schemas before the request reaches the service layer. A global FastAPI exception handler catches `RequestValidationError` and formats it as a structured `400` response.

---

## 4. Concurrency & Connection Pooling

- Async SQLAlchemy (`create_async_engine`) with `asyncpg` driver — fully non-blocking DB I/O.
- Connection pool: `pool_size=10`, `max_overflow=20` (tunable via env).
- Sessions are scoped per-request via FastAPI dependency injection (`AsyncSession` via `async_sessionmaker`).
- Borrow operation uses `SELECT FOR UPDATE` — see [02-schema.md](02-schema.md) for the full flow.

---

## 5. Scale Assumptions

Designed for: ~500 members, ~5,000 books, ~50 concurrent users.

At this scale:
- No caching layer needed — PostgreSQL with proper indexes handles it comfortably.
- No read replicas needed.
- A single Postgres instance is sufficient.

**If scale grows 10x:**
- Add Redis for catalog caching (book list, search results).
- Consider a read replica for search-heavy workloads.
- Move to cursor-based pagination (keyset) instead of offset for large pages.

---

## 6. What's Out of Scope

| Feature | Status | Notes |
|---|---|---|
| Authentication / JWT | Delivered (API Key) | `X-API-Key` header required on all `/api/v1/*` routes; key configured via `API_KEY` env var; `/health` remains public |
| Role-based access control | Out of scope | All authenticated callers treated as trusted staff; no user roles defined in requirements |
| Fine calculation | Out of scope | Overdue detection is included; fine amounts not defined in requirements |
| Email notifications | Out of scope | No SMTP config; can be added with a background task |
| Multi-tenancy | Out of scope | Single library instance |
| Individual copy tracking | Out of scope | `total_copies` integer field used instead (ADR-006) |

---

## 7. Project Structure

```
library-service/
│
├── docs/                            ← Design documents (this folder)
│   ├── README.md                    ← Index + tech stack + build sequence
│   ├── 01-adr.md                    ← Architecture decisions
│   ├── 02-schema.md                 ← Database schema + concurrency
│   ├── 03-api-design.md             ← REST endpoints + contracts
│   └── 04-non-functional.md         ← This file
│
├── backend/
│   ├── app/
│   │   ├── main.py                  ← FastAPI app, middleware, routers registered
│   │   ├── config.py                ← pydantic-settings: env var loading
│   │   ├── database.py              ← Async engine, session factory, Base
│   │   ├── models/                  ← SQLAlchemy ORM models
│   │   │   ├── __init__.py
│   │   │   ├── book.py
│   │   │   ├── member.py
│   │   │   └── loan.py
│   │   ├── schemas/                 ← Pydantic request/response schemas
│   │   │   ├── __init__.py
│   │   │   ├── book.py
│   │   │   ├── member.py
│   │   │   ├── loan.py
│   │   │   └── common.py            ← Pagination schema, error schema
│   │   ├── routers/                 ← FastAPI route handlers (thin layer)
│   │   │   ├── __init__.py
│   │   │   ├── books.py
│   │   │   ├── members.py
│   │   │   ├── loans.py
│   │   │   └── health.py
│   │   ├── services/                ← All business logic lives here
│   │   │   ├── __init__.py
│   │   │   ├── book_service.py
│   │   │   ├── member_service.py
│   │   │   └── loan_service.py      ← Borrow lock, overdue detection
│   │   └── exceptions.py            ← Custom exception classes + global handler
│   │
│   ├── alembic/
│   │   ├── env.py
│   │   ├── script.py.mako
│   │   └── versions/
│   │       └── 001_initial_schema.py
│   │
│   ├── tests/
│   │   ├── conftest.py              ← Async test DB setup, fixtures
│   │   ├── unit/
│   │   │   ├── test_book_service.py
│   │   │   ├── test_member_service.py
│   │   │   └── test_loan_service.py
│   │   └── integration/
│   │       ├── test_books_api.py
│   │       ├── test_members_api.py
│   │       └── test_loans_api.py
│   │
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── alembic.ini
│   └── .env.example
│
├── frontend/
│   ├── app/                         ← Next.js 14 App Router
│   │   ├── layout.tsx
│   │   ├── page.tsx                 ← Dashboard: summary cards
│   │   ├── books/
│   │   │   ├── page.tsx             ← Book list + search
│   │   │   ├── [id]/page.tsx        ← Book detail + loan history
│   │   │   └── new/page.tsx         ← Add book form
│   │   ├── members/
│   │   │   ├── page.tsx             ← Member list
│   │   │   ├── [id]/page.tsx        ← Member detail + active loans
│   │   │   └── new/page.tsx         ← Register member form
│   │   └── loans/
│   │       ├── page.tsx             ← Loan list with status filter
│   │       └── new/page.tsx         ← Borrow book form
│   ├── components/
│   │   ├── ui/                      ← Reusable UI primitives (buttons, tables, badges)
│   │   └── layout/                  ← Navbar, sidebar, page wrapper
│   ├── lib/
│   │   └── api.ts                   ← Typed API client (fetch wrapper)
│   ├── Dockerfile
│   ├── next.config.ts
│   ├── tailwind.config.ts
│   └── package.json
│
├── docker-compose.yml               ← Postgres + backend + frontend, one command
└── README.md                        ← Setup, run, test instructions
```

---

## 8. Layering Rules

To keep the codebase maintainable:

| Layer | Responsibility | May NOT |
|---|---|---|
| **Routers** | Parse HTTP request, call service, return HTTP response | Contain business logic or DB queries |
| **Services** | Business logic, validation beyond Pydantic, orchestration | Know about HTTP (no `Request`/`Response`) |
| **Models** | DB table definition only | Contain business logic |
| **Schemas** | Input/output shape + Pydantic validation | Reference SQLAlchemy models directly |

This separation makes unit-testing the service layer straightforward — no HTTP context needed.
