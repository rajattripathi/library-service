# Neighborhood Library Service — Design Index

**Author:** Rajat Tripathi  
**Date:** March 25, 2026  
**Version:** 1.0

---

## What This Is

A full-stack library management service for a small neighborhood library. Staff can manage books and members, record borrowing and returning operations, and query loan history.

---

## Tech Stack

| Layer | Technology | Rationale |
|---|---|---|
| API Server | Python 3.12 + FastAPI | Async-first, automatic OpenAPI docs, type-safe |
| Database | PostgreSQL 16 | Relational integrity, transactions, ACID guarantees |
| ORM / Migrations | SQLAlchemy 2.x (async) + Alembic | Industry standard, async support, migration tracking |
| Frontend | Next.js 14 (App Router) + Tailwind CSS | Minimal CRUD UI, SSR-capable, React ecosystem |
| Containerization | Docker + Docker Compose | One-command local setup for evaluators |
| Validation | Pydantic v2 | Co-located with FastAPI, strict type coercion |
| Logging | Python `logging` with structured JSON output | Observable, parseable by any log aggregator |

---

## Design Documents

| Doc | Contents |
|---|---|
| [01-adr.md](01-adr.md) | Architecture Decision Records — every major design choice with rationale |
| [02-schema.md](02-schema.md) | PostgreSQL schema — tables, indexes, constraints, concurrency strategy |
| [03-api-design.md](03-api-design.md) | REST API contract — endpoints, query params, pagination, error format |
| [04-non-functional.md](04-non-functional.md) | Observability, config, validation, scale assumptions, project structure, out of scope |

---

## Implementation Sequence

1. **Database schema** — Alembic migration `001_initial_schema.py`
2. **SQLAlchemy models** — `books`, `members`, `loans`
3. **Pydantic schemas** — request/response contracts
4. **Service layer** — business logic (borrow lock, soft delete, overdue detection)
5. **Routers** — FastAPI route handlers wired to services
6. **Global error handler + health endpoint**
7. **Tests** — unit (services) + integration (routes against test DB)
8. **Next.js frontend** — API client + pages for books, members, loans
9. **Docker Compose** — wire everything together
10. **README** — setup, run, test instructions
