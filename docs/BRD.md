# Business Requirements Document (BRD)
## Neighborhood Library Service

**Version:** 1.0  
**Date:** March 25, 2026  
**Status:** Delivered

---

## 1. Purpos

This document captures the business requirements for the Neighborhood Library Service and maps each requirement to the corresponding delivered implementation. It serves as the traceability record between what was asked and what was built.

---

## 2. Business Context

A small neighborhood library needs a digital system to manage its book cataloging, member registration, and lending operations. Library staff must be able to perform all day-to-day operations — adding books, registering members, recording borrow/return events, and querying outstanding loans — through both a web interface and a programmatic API.

---

## 3. Stakeholders

| Role | Interest |
|---|---|
| Library Staff | Primary users — manage books, members, loans via web UI |
| Developers/Integrators | Consume the REST API to build extensions or reporting tools |
| Library Management | Audit history of who borrowed what and when |

---

## 4. Scope

### In Scope
- Book catalog management (CRUD)
- Member registry management (CRUD)
- Borrowing and returning operations
- Loan query and history
- Web frontend for staff use
- REST API with documentation
- Containerized deployment

### Out of Scope
- Authentication / authorization (documented as ADR-007, ready to layer in)
- Fine/fee tracking
- Email notifications
- Mobile app
- Multi-branch inventory

---

## 5. Functional Requirements & Delivery Status

### FR-1: Track Books

> *"The library needs to track: Books (title, author, etc.)"*

| # | Requirement | Delivered | Evidence |
|---|---|---|---|
| FR-1.1 | Store book records with title and author | ✅ | `books` table — `title`, `author` columns (NOT NULL) |
| FR-1.2 | Support additional book metadata | ✅ | `isbn`, `genre`, `published_year`, `total_copies` fields |
| FR-1.3 | Create a book record | ✅ | `POST /api/v1/books` |
| FR-1.4 | Update a book record | ✅ | `PATCH /api/v1/books/{id}` (partial update) |
| FR-1.5 | List/search books | ✅ | `GET /api/v1/books` with `search`, `author`, `genre`, `available` filters and pagination |
| FR-1.6 | Retrieve a single book | ✅ | `GET /api/v1/books/{id}` |
| FR-1.7 | Remove a book record | ✅ | `DELETE /api/v1/books/{id}` — soft delete preserving loan history |
| FR-1.8 | Track available copies | ✅ | `total_copies - active_loan_count` computed at query time |

---

### FR-2: Track Members

> *"The library needs to track: Members (name, contact info, etc.)"*

| # | Requirement | Delivered | Evidence |
|---|---|---|---|
| FR-2.1 | Store member records with name | ✅ | `members` table — `name` column (NOT NULL) |
| FR-2.2 | Store contact information | ✅ | `email` (unique, required), `phone` (optional) |
| FR-2.3 | Create a member record | ✅ | `POST /api/v1/members` |
| FR-2.4 | Update a member record | ✅ | `PATCH /api/v1/members/{id}` (partial update) |
| FR-2.5 | List members | ✅ | `GET /api/v1/members` with pagination |
| FR-2.6 | Retrieve a single member | ✅ | `GET /api/v1/members/{id}` |
| FR-2.7 | Remove a member record | ✅ | `DELETE /api/v1/members/{id}` — soft delete preserving loan history |

---

### FR-3: Track Borrowing & Returning

> *"The library needs to track: Borrowing/Returning operations (who borrowed what, when, etc.)"*

| # | Requirement | Delivered | Evidence |
|---|---|---|---|
| FR-3.1 | Record when a member borrows a book | ✅ | `POST /api/v1/loans` — creates loan row with `member_id`, `book_id`, `borrowed_at` |
| FR-3.2 | Record when a borrowed book is returned | ✅ | `POST /api/v1/loans/{id}/return` — sets `returned_at` on the loan row |
| FR-3.3 | Track who borrowed what and when | ✅ | `loans` table — full history with `member_id`, `book_id`, `borrowed_at`, `returned_at`, `due_date` |
| FR-3.4 | Prevent borrowing unavailable books | ✅ | `BookNotAvailableError` (HTTP 409) when `available_copies = 0` |
| FR-3.5 | Prevent double-returning a book | ✅ | `AlreadyReturnedError` (HTTP 409) when `returned_at` is already set |
| FR-3.6 | Concurrency safety on borrow | ✅ | `SELECT ... FOR UPDATE` on the book row (ADR-005) |

---

### FR-4: Query Borrowed Books

> *"Query or list borrowed books in some fashion (e.g., all books a certain member has out)"*

| # | Requirement | Delivered | Evidence |
|---|---|---|---|
| FR-4.1 | List all loans (filterable) | ✅ | `GET /api/v1/loans?status=active\|returned\|overdue` |
| FR-4.2 | All loans for a specific member | ✅ | `GET /api/v1/members/{id}/loans` |
| FR-4.3 | All loans for a specific book | ✅ | `GET /api/v1/books/{id}/loans` |
| FR-4.4 | Filter by active/returned/overdue | ✅ | `status` query param on loan list |
| FR-4.5 | Overdue detection | ✅ | Loans where `returned_at IS NULL AND due_date < NOW()` are flagged `overdue` |

---

### FR-5: Minimal Frontend

> *"Provide web frontend by using React (Next.js preferably)"*

| # | Requirement | Delivered | Evidence |
|---|---|---|---|
| FR-5.1 | Next.js frontend | ✅ | Next.js 14 App Router at `http://localhost:3000` |
| FR-5.2 | View dashboard summary | ✅ | Dashboard page — total books, members, active loans, overdue loans |
| FR-5.3 | Add a book via UI | ✅ | `/books/new` form — title, author, ISBN, genre, year, copies |
| FR-5.4 | Add a member via UI | ✅ | `/members/new` form — name, email, phone |
| FR-5.5 | Borrow a book via UI | ✅ | `/loans/new` form — select member + book |
| FR-5.6 | Return a book via UI | ✅ | Return button on Loans page — updates status immediately |
| FR-5.7 | Filter loans by status | ✅ | Active / Returned / Overdue tabs on Loans page |

---

## 6. Technical Requirements & Delivery Status

### TR-1: Python Server Implementation

> *"Python for the server implementation"*

| # | Requirement | Delivered | Evidence |
|---|---|---|---|
| TR-1.1 | Python backend | ✅ | Python 3.12 + FastAPI 0.115 |
| TR-1.2 | Async implementation | ✅ | `async/await` throughout; SQLAlchemy async engine with asyncpg |

---

### TR-2: REST Service Interface

> *"REST or gRPC with Protocol Buffers for the service interface"*

| # | Requirement | Delivered | Evidence |
|---|---|---|---|
| TR-2.1 | REST API | ✅ | All endpoints under `/api/v1/` (see `docs/03-api-design.md`) |
| TR-2.2 | API documentation | ✅ | Swagger UI at `/docs`, ReDoc at `/redoc` (auto-generated from OpenAPI) |
| TR-2.3 | Structured error responses | ✅ | All errors return `{ "error": { "code": "...", "message": "..." } }` |
| TR-2.4 | Versioned API | ✅ | `/api/v1/` prefix on all routes (ADR-008) |
| TR-2.5 | API Key authentication | ✅ | `X-API-Key` header required; validated via `app/auth.py` FastAPI dependency; key injected from `API_KEY` env var |

---

### TR-3: PostgreSQL Data Store

> *"PostgreSQL as the data store"*

| # | Requirement | Delivered | Evidence |
|---|---|---|---|
| TR-3.1 | PostgreSQL database | ✅ | PostgreSQL 16 (Docker: `postgres:16-alpine`) |
| TR-3.2 | Schema migrations | ✅ | Alembic (async) — applied automatically at startup by `migrate` container |
| TR-3.3 | Relationships enforced at DB level | ✅ | Foreign key constraints: `loans.book_id → books.id`, `loans.member_id → members.id` |
| TR-3.4 | Unique constraints | ✅ | `books.isbn` unique, `members.email` unique |

---

### TR-4: Schema Design

> *"Design the Database Schema"*

| # | Requirement | Delivered | Evidence |
|---|---|---|---|
| TR-4.1 | Normalized schema | ✅ | 3 tables: `books`, `members`, `loans` (see `docs/02-schema.md`) |
| TR-4.2 | Relationships | ✅ | `loans` is the junction — one book + one member per loan |
| TR-4.3 | Audit timestamps | ✅ | `created_at`, `updated_at`, `deleted_at` on every entity |
| TR-4.4 | Soft deletes | ✅ | `deleted_at` pattern — history preserved (ADR-003) |
| TR-4.5 | Indexed for performance | ✅ | Full-text GIN index on title, partial indexes for active records |

---

### TR-5: Documentation & Delivery

> *"Provide a short README detailing how to set up the database, run the server, etc."*

| # | Requirement | Delivered | Evidence |
|---|---|---|---|
| TR-5.1 | README with setup instructions | ✅ | `README.md` — Docker Compose quickstart, local dev setup |
| TR-5.2 | Database setup instructions | ✅ | `docker compose up --build` runs migrations automatically |
| TR-5.3 | How to run the server | ✅ | README covers Docker path and local Python path |
| TR-5.4 | Environment variable documentation | ✅ | `.env.example` in `backend/` |
| TR-5.5 | Architecture decisions documented | ✅ | `docs/01-adr.md` — 8 ADRs |
| TR-5.6 | Schema documented | ✅ | `docs/02-schema.md` — DDL + design notes |
| TR-5.7 | API design documented | ✅ | `docs/03-api-design.md` — all endpoints, query params, request/response shapes |

---

## 7. Evaluation Criteria Mapping

> *How the delivered solution maps to each stated evaluation criterion.*

### 7.1 Schema Design

| Criterion | How it's met |
|---|---|
| Clarity | 3 well-named tables (`books`, `members`, `loans`) with explicit column types and constraints. Full DDL in `docs/02-schema.md`. |
| Normalization | Each entity in its own table. `loans` is the proper relational link — no data duplication. |
| Relationships | FK constraints at the DB level. ORM relationships defined in SQLAlchemy models. |
| Performance | GIN full-text index on title; partial indexes on active records; `SELECT FOR UPDATE` for concurrency. |

### 7.2 Service Interface

| Criterion | How it's met |
|---|---|
| Intuitive endpoints | RESTful resource naming: `GET /api/v1/books`, `POST /api/v1/loans`, `POST /api/v1/loans/{id}/return` |
| Well-structured | Consistent request/response shapes. Errors always return `{ "error": { "code", "message" } }`. |
| Documented | Swagger UI auto-generated from code. `docs/03-api-design.md` as human-readable reference. |
| Versioned | `/api/v1/` prefix ensures backward-compatible evolution. |

### 7.3 Code Quality

| Criterion | How it's met |
|---|---|
| Organization | Layered architecture: `routes → services → repositories → models`. Each concern in its own module. |
| Readability | Pydantic schemas for all I/O. Service functions named after actions (`borrow_book`, `return_book`). |
| Maintainability | Domain exceptions (`BookNotAvailableError`, `DuplicateISBNError`) isolate error handling. Settings via `pydantic-settings` fail fast at startup. |
| Testability | E2E Playwright test suite (`e2e/`) — 14 tests covering API and UI flows. |

### 7.4 Documentation

| Criterion | How it's met |
|---|---|
| Ease of setup | One command: `docker compose up --build`. No PostgreSQL or Python install required. |
| How to test | README covers Swagger UI, manual cURL examples, and running the Playwright E2E suite. |
| API reference | `/docs` (Swagger UI) live within the running service. `docs/03-api-design.md` offline reference. |

---

## 8. Error Handling (Optional Tip Coverage)

> *"Consider adding error handling for cases like trying to borrow a book that's already checked out."*

| Scenario | HTTP Status | Error Code | Implemented |
|---|---|---|---|
| Borrow a book with 0 available copies | 409 | `BOOK_NOT_AVAILABLE` | ✅ |
| Return a book already returned | 409 | `ALREADY_RETURNED` | ✅ |
| Duplicate ISBN when creating a book | 409 | `DUPLICATE_ISBN` | ✅ |
| Duplicate email when registering a member | 409 | `DUPLICATE_EMAIL` | ✅ |
| Book not found | 404 | `BOOK_NOT_FOUND` | ✅ |
| Member not found | 404 | `MEMBER_NOT_FOUND` | ✅ |
| Loan not found | 404 | `LOAN_NOT_FOUND` | ✅ |
| Invalid input (validation failure) | 400 | `VALIDATION_ERROR` | ✅ |
| DB unreachable | 503 | (health endpoint) | ✅ |

---

## 9. Input Validation (Optional Tip Coverage)

> *"Implementing validation (e.g., ensuring valid inputs for new records)."*

| Field | Rule | Enforced By |
|---|---|---|
| `books.title` | Required, 1–500 chars | Pydantic schema |
| `books.author` | Required, 1–300 chars | Pydantic schema |
| `books.isbn` | Optional; ISBN-10 or ISBN-13 format if provided | Pydantic regex validator |
| `books.published_year` | Optional; integer 1000–2100 | Pydantic schema |
| `books.total_copies` | Required; integer ≥ 1 | Pydantic schema |
| `members.name` | Required, 1–300 chars | Pydantic schema |
| `members.email` | Required; valid email format | Pydantic `EmailStr` |
| `loans.book_id` | Must reference an existing, non-deleted book | Service layer |
| `loans.member_id` | Must reference an existing, non-deleted member | Service layer |

---

## 10. Delivery Checklist

| Item | Status |
|---|---|
| ✅ Database schema designed | Done — `docs/02-schema.md` |
| ✅ REST API implemented | Done — FastAPI, all endpoints live |
| ✅ Python server running | Done — `docker compose up --build` |
| ✅ PostgreSQL integrated | Done — migrations run automatically |
| ✅ Authentication (API Key) | Done — `X-API-Key` on all `/api/v1/*` routes |
| ✅ Books CRUD | Done |
| ✅ Members CRUD | Done |
| ✅ Borrow operation | Done |
| ✅ Return operation | Done |
| ✅ Loan queries | Done — by status, by member, by book |
| ✅ Overdue detection | Done |
| ✅ Minimal Next.js frontend | Done — all operations accessible via UI |
| ✅ README / setup documentation | Done — `README.md` |
| ✅ Architecture decisions documented | Done — `docs/01-adr.md` |
| ✅ API design documented | Done — `docs/03-api-design.md` + Swagger UI |
| ✅ End-to-end tests | Done — 14 Playwright tests, all passing |
| ✅ Dockerized deployment | Done — `docker compose up --build` |

---

## 11. Known Gaps & Future Work

| Item | Notes |
|---|---|
| Fine/fee tracking | Not in requirements. Schema extensible: add `fines` table referencing `loans`. |
| Email notifications | Not in requirements. Could be added as an async background task (e.g., Celery + SMTP). |
| Overdue UI | Overdue loans are queryable via API and filterable in the UI; no automated escalation. |
| Pagination in UI | API is paginated; frontend currently shows first page (sufficient for neighborhood scale). |
