# Database Schema

**Database:** PostgreSQL 16  
**ORM:** SQLAlchemy 2.x (async)  
**Migrations:** Alembic

---

## Entity Relationship Overview

```
books (1) ──────< loans (M) >────── (1) members
```

- One book can appear in many loans (sequentially — not concurrently for a single copy).
- One member can have many loans.
- A loan links exactly one book to exactly one member.

---

## Table: `books`

```sql
CREATE TABLE books (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title           TEXT NOT NULL CHECK (LENGTH(title) BETWEEN 1 AND 500),
    author          TEXT NOT NULL CHECK (LENGTH(author) BETWEEN 1 AND 300),
    isbn            TEXT UNIQUE,                           -- optional, unique if provided
    genre           TEXT,
    published_year  INTEGER CHECK (published_year BETWEEN 1000 AND 2100),
    total_copies    INTEGER NOT NULL DEFAULT 1 CHECK (total_copies >= 1),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ                            -- soft delete (ADR-003)
);

-- Indexes
CREATE INDEX idx_books_title_fts  ON books USING gin(to_tsvector('english', title));
CREATE INDEX idx_books_author     ON books (author);
CREATE INDEX idx_books_active     ON books (id) WHERE deleted_at IS NULL;
```


---

## Table: `members`

```sql
CREATE TABLE members (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        TEXT NOT NULL CHECK (LENGTH(name) BETWEEN 1 AND 300),
    email       TEXT UNIQUE NOT NULL,
    phone       TEXT,
    joined_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at  TIMESTAMPTZ                            -- soft delete (ADR-003)
);

-- Indexes
CREATE INDEX idx_members_email   ON members (email);
CREATE INDEX idx_members_active  ON members (id) WHERE deleted_at IS NULL;
```

**Design notes:**
- `email` is the natural unique identifier for a member — unique constraint enforced at DB level.
- `phone` is optional — library may not require it.
- `joined_at` is distinct from `created_at` — separates business time from system time.

---

## Table: `loans`

```sql
CREATE TABLE loans (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    book_id         BIGINT NOT NULL REFERENCES books(id)   ON DELETE RESTRICT,
    member_id       BIGINT NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
    borrowed_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    due_at          TIMESTAMPTZ NOT NULL,               -- borrowed_at + LOAN_DURATION_DAYS
    returned_at     TIMESTAMPTZ,                        -- NULL = currently out
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_loans_book_id   ON loans (book_id);
CREATE INDEX idx_loans_member_id ON loans (member_id);
CREATE INDEX idx_loans_active    ON loans (book_id)  WHERE returned_at IS NULL;
CREATE INDEX idx_loans_overdue   ON loans (due_at)   WHERE returned_at IS NULL;
```

**Design notes:**
- `ON DELETE RESTRICT` on both FKs enforces ADR-003 — you cannot hard-delete a book or member that has loan records. Forces use of soft delete.
- Partial index `WHERE returned_at IS NULL` makes "books currently out" extremely fast — only indexes active loans, not the full history.
- Partial index on `due_at WHERE returned_at IS NULL` makes overdue detection a cheap index scan.
- `due_at` is set at borrow time = `borrowed_at + LOAN_DURATION_DAYS` (env var, default 14).
- Table is append-only per ADR-004. No `UPDATE` except setting `returned_at`.

---

## Concurrency: Borrow Operation (ADR-005)

The borrow flow uses pessimistic locking to prevent double-borrowing race conditions:

```sql
BEGIN;

  -- 1. Lock the book row exclusively for this transaction
  SELECT id, total_copies
  FROM books
  WHERE id = $1 AND deleted_at IS NULL
  FOR UPDATE;

  -- 2. Count how many copies are currently out
  SELECT COUNT(*) AS active_loans
  FROM loans
  WHERE book_id = $1
    AND returned_at IS NULL;

  -- 3a. If active_loans < total_copies → insert the loan
  INSERT INTO loans (book_id, member_id, borrowed_at, due_at)
  VALUES ($1, $2, NOW(), NOW() + INTERVAL '14 days');

  -- 3b. If active_loans >= total_copies → raise error (409 Conflict)

COMMIT;
```

Any concurrent borrow request on the same book will block at step 1 until this transaction commits, then re-evaluate availability. This guarantees no copy is over-borrowed.

---

## Overdue Detection Query

```sql
SELECT l.*, b.title, m.name, m.email
FROM loans l
JOIN books b   ON b.id = l.book_id
JOIN members m ON m.id = l.member_id
WHERE l.returned_at IS NULL
  AND l.due_at < NOW()
ORDER BY l.due_at ASC;
```

Uses the `idx_loans_overdue` partial index — fast regardless of history size.

---

## Migration Strategy

- Alembic manages all schema changes.
- Initial migration: `alembic/versions/001_initial_schema.py`
- Never run raw DDL against an existing database — always through Alembic.
- `updated_at` is maintained via a SQLAlchemy `onupdate` hook (not a DB trigger) to keep the schema simple.
