# Neighborhood Library Service

A full-stack library management system built with **FastAPI**, **PostgreSQL**, and **Next.js**.

Staff can manage books and members, record borrowing and returning operations, and query loan history — all through a clean web interface and a fully documented REST API.

---

## Tech Stack

| Layer | Technology |
|---|---|
| API | Python 3.12 + FastAPI |
| Database | PostgreSQL 16 |
| ORM / Migrations | SQLAlchemy 2.x (async) + Alembic |
| Frontend | Next.js 14 (App Router) + Tailwind CSS |
| Containerisation | Docker + Docker Compose |

---

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (includes Docker Compose)
- That's it for the Docker path. For local development, you'll also need Python 3.12+ and Node 20+.

---

## Quickstart — Docker (recommended)

This runs the database, runs migrations, starts the API, and starts the frontend — all with one command.

```bash
git clone <repo-url>
cd library-service

docker compose up --build
```

Once all services are healthy:

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| API (Swagger UI) | http://localhost:8000/docs |
| API (ReDoc) | http://localhost:8000/redoc |
| Health check | http://localhost:8000/health |

To stop everything:

```bash
docker compose down
```

To stop and remove the database volume (full reset):

```bash
docker compose down -v
```

---

## Local Development (without Docker)

### 1. Start PostgreSQL

You can use Docker just for the database:

```bash
docker compose up db -d
```

Or point `DATABASE_URL` at any running PostgreSQL 16 instance.

### 2. Backend

```bash
cd backend

# Create and activate a virtual environment
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env — set DATABASE_URL if different from the default

# Run database migrations
alembic upgrade head

# Start the API server
uvicorn app.main:app --reload --port 8000
```

API is now running at http://localhost:8000
Interactive docs at http://localhost:8000/docs

### 3. Frontend

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local

# Start the dev server
npm run dev
```

Frontend is now running at http://localhost:3000

---

## Running Tests

Tests require a running PostgreSQL instance. By default they target `library_test` database.

```bash
cd backend

# Start the test database (if not already running)
docker compose up db -d

# Create the test database
docker exec -it library-service-db-1 psql -U library_user -c "CREATE DATABASE library_test;"

# Run all tests
pytest

# With coverage report
pytest --cov=app --cov-report=term-missing
```

---

## Environment Variables

All configuration is via environment variables. Copy `.env.example` to `.env` in the `backend/` folder:

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | — | PostgreSQL connection string (required) |
| `LOAN_DURATION_DAYS` | `14` | How many days before a loan is overdue |
| `LOG_LEVEL` | `INFO` | Logging level: `DEBUG`, `INFO`, `WARNING`, `ERROR` |
| `ENVIRONMENT` | `development` | `development` or `production` |
| `ALLOWED_ORIGINS` | `http://localhost:3000` | Comma-separated CORS origins |
| `DB_POOL_SIZE` | `10` | SQLAlchemy connection pool size |
| `DB_MAX_OVERFLOW` | `20` | Max connections above pool size |

---

## API Summary

All endpoints are under `/api/v1`. Full interactive documentation is at `/docs`.

### Books
| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/books` | List books (paginated, searchable) |
| `POST` | `/api/v1/books` | Add a book |
| `GET` | `/api/v1/books/{id}` | Get book details |
| `PATCH` | `/api/v1/books/{id}` | Update a book |
| `DELETE` | `/api/v1/books/{id}` | Soft-delete a book |
| `GET` | `/api/v1/books/{id}/loans` | Loan history for a book |

### Members
| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/members` | List members (paginated) |
| `POST` | `/api/v1/members` | Register a member |
| `GET` | `/api/v1/members/{id}` | Get member details |
| `PATCH` | `/api/v1/members/{id}` | Update a member |
| `DELETE` | `/api/v1/members/{id}` | Soft-delete a member |
| `GET` | `/api/v1/members/{id}/loans` | All loans for a member |

### Loans
| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/loans` | Borrow a book |
| `POST` | `/api/v1/loans/{id}/return` | Return a book |
| `GET` | `/api/v1/loans` | List loans (filter by status, member, book) |
| `GET` | `/api/v1/loans/{id}` | Get loan details |

### Example: Borrow a book

```bash
curl -X POST http://localhost:8000/api/v1/loans \
  -H "Content-Type: application/json" \
  -d '{"book_id": 1, "member_id": 1}'
```

### Example: Return a book

```bash
curl -X POST http://localhost:8000/api/v1/loans/1/return
```

### Example: List overdue loans

```bash
curl "http://localhost:8000/api/v1/loans?status=overdue"
```

---

## Project Structure

```
library-service/
├── docs/                    ← Design documents
│   ├── README.md            ← Design index
│   ├── 01-adr.md            ← Architecture decisions
│   ├── 02-schema.md         ← Database schema
│   ├── 03-api-design.md     ← API contract
│   └── 04-non-functional.md ← Observability, config, structure
├── backend/
│   ├── app/
│   │   ├── main.py          ← FastAPI entry point
│   │   ├── config.py        ← Settings (pydantic-settings)
│   │   ├── database.py      ← Async engine + session
│   │   ├── models/          ← SQLAlchemy ORM models
│   │   ├── schemas/         ← Pydantic request/response schemas
│   │   ├── routers/         ← HTTP route handlers
│   │   ├── services/        ← Business logic
│   │   └── exceptions.py    ← Error types + global handler
│   ├── alembic/             ← Database migrations
│   ├── tests/               ← Integration tests
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── app/                 ← Next.js App Router pages
│   ├── components/          ← Reusable UI components
│   ├── lib/                 ← API client + TypeScript types
│   └── Dockerfile
├── docker-compose.yml
└── README.md                ← This file
```

---

## Design Notes

A few intentional decisions worth highlighting:

- **Soft deletes** — books and members are never hard-deleted. A `deleted_at` timestamp marks them inactive, preserving loan history.
- **Concurrency-safe borrowing** — the borrow operation uses `SELECT FOR UPDATE` to prevent race conditions when two requests try to check out the last copy simultaneously.
- **Append-only loans** — every borrow creates a new row; returning a book updates `returned_at`. Full history is always intact.
- **No authentication** — all callers are treated as trusted staff. The route structure is ready for JWT middleware to be added as a layer without schema changes.
- **Overdue detection** — loans past their `due_at` date with no `returned_at` are flagged as `overdue` at read time (not stored).

Full rationale for every decision is in [docs/01-adr.md](docs/01-adr.md).
