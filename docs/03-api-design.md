# REST API Design

**Base URL:** `/api/v1`  
**Format:** JSON  
**Docs:** Auto-generated at `/docs` (Swagger UI) and `/redoc`

---

## Resources & Endpoints

### Books

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/books` | List books (paginated, filterable) |
| `GET` | `/api/v1/books/{id}` | Get a single book |
| `POST` | `/api/v1/books` | Create a new book |
| `PATCH` | `/api/v1/books/{id}` | Update book fields (partial update) |
| `DELETE` | `/api/v1/books/{id}` | Soft-delete a book |

### Members

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/members` | List members (paginated) |
| `GET` | `/api/v1/members/{id}` | Get a single member |
| `POST` | `/api/v1/members` | Register a new member |
| `PATCH` | `/api/v1/members/{id}` | Update member info (partial update) |
| `DELETE` | `/api/v1/members/{id}` | Soft-delete a member |
| `GET` | `/api/v1/members/{id}/loans` | All loans for a specific member |

### Loans

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/loans` | Borrow a book |
| `POST` | `/api/v1/loans/{id}/return` | Return a borrowed book |
| `GET` | `/api/v1/loans` | List loans (filterable) |
| `GET` | `/api/v1/loans/{id}` | Get a single loan |
| `GET` | `/api/v1/books/{id}/loans` | Loan history for a specific book |

### System

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Health check — DB connectivity + uptime |

---

## Query Parameters

### Book list (`GET /api/v1/books`)

| Param | Type | Description |
|---|---|---|
| `page` | int | Page number (default: 1) |
| `size` | int | Page size (default: 20, max: 100) |
| `search` | string | Full-text search on title |
| `author` | string | Filter by author (exact or partial) |
| `genre` | string | Filter by genre |
| `available` | bool | If true, only books with available copies |

### Loan list (`GET /api/v1/loans`)

| Param | Type | Description |
|---|---|---|
| `page` | int | Page number (default: 1) |
| `size` | int | Page size (default: 20, max: 100) |
| `member_id` | int | Filter by member |
| `book_id` | int | Filter by book |
| `status` | string | `active` \| `returned` \| `overdue` |

---

## Request / Response Shapes

### `POST /api/v1/books`

**Request:**
```json
{
  "title": "Dune",
  "author": "Frank Herbert",
  "isbn": "978-0-441-17271-9",
  "genre": "Science Fiction",
  "published_year": 1965,
  "total_copies": 2
}
```

**Response `201 Created`:**
```json
{
  "id": 1,
  "title": "Dune",
  "author": "Frank Herbert",
  "isbn": "978-0-441-17271-9",
  "genre": "Science Fiction",
  "published_year": 1965,
  "total_copies": 2,
  "available_copies": 2,
  "created_at": "2026-03-25T10:00:00Z",
  "updated_at": "2026-03-25T10:00:00Z"
}
```

---

### `POST /api/v1/members`

**Request:**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "phone": "+1-555-0100"
}
```

**Response `201 Created`:**
```json
{
  "id": 42,
  "name": "Jane Doe",
  "email": "jane@example.com",
  "phone": "+1-555-0100",
  "joined_at": "2026-03-25T10:00:00Z"
}
```

---

### `POST /api/v1/loans` (Borrow)

**Request:**
```json
{
  "book_id": 1,
  "member_id": 42
}
```

**Response `201 Created`:**
```json
{
  "id": 101,
  "book_id": 1,
  "member_id": 42,
  "borrowed_at": "2026-03-25T10:00:00Z",
  "due_at": "2026-04-08T10:00:00Z",
  "returned_at": null,
  "status": "active"
}
```

---

### `POST /api/v1/loans/{id}/return`

**Request:** No body required.

**Response `200 OK`:**
```json
{
  "id": 101,
  "book_id": 1,
  "member_id": 42,
  "borrowed_at": "2026-03-25T10:00:00Z",
  "due_at": "2026-04-08T10:00:00Z",
  "returned_at": "2026-04-01T14:30:00Z",
  "status": "returned"
}
```

---

### `GET /api/v1/books` (Paginated List)

**Response `200 OK`:**
```json
{
  "data": [
    {
      "id": 1,
      "title": "Dune",
      "author": "Frank Herbert",
      "available_copies": 1,
      "total_copies": 2
    }
  ],
  "pagination": {
    "page": 1,
    "size": 20,
    "total": 145,
    "pages": 8
  }
}
```

---

## Error Response Contract

All errors return a consistent JSON envelope regardless of the failure type:

```json
{
  "error": {
    "code": "BOOK_NOT_AVAILABLE",
    "message": "No copies of this book are currently available to borrow.",
    "detail": null
  }
}
```

### Error Codes

| HTTP Status | Code | When |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Missing/invalid request fields |
| `404` | `NOT_FOUND` | Resource doesn't exist or is soft-deleted |
| `409` | `BOOK_NOT_AVAILABLE` | All copies currently borrowed |
| `409` | `ALREADY_RETURNED` | Loan already has a return date |
| `409` | `DUPLICATE_EMAIL` | Member email already registered |
| `409` | `BOOK_HAS_ACTIVE_LOANS` | Tried to delete a book with active loans |
| `409` | `MEMBER_HAS_ACTIVE_LOANS` | Tried to delete a member with active loans |
| `500` | `INTERNAL_ERROR` | Unexpected server error |

---

## Computed Field: `status` on Loans

The `status` field is never stored in the DB — it is computed at read time:

```python
def compute_status(loan) -> str:
    if loan.returned_at is not None:
        return "returned"
    if loan.due_at < datetime.now(timezone.utc):
        return "overdue"
    return "active"
```

---

## HTTP Method Semantics

- `POST /loans` — creates a new loan (borrow). Idempotency not assumed.
- `POST /loans/{id}/return` — action endpoint, not a resource creation. Returns `409` if already returned.
- `PATCH` — partial update only. Fields not included in the body are not modified.
- `DELETE` — sets `deleted_at`, never removes the row.
