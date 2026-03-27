# Architecture Decision Records (ADRs)

> Each decision below documents what was chosen, why, and what trade-offs were accepted.

---

## ADR-001: REST over gRPC

**Decision:** REST with FastAPI and auto-generated OpenAPI/Swagger docs.  
**Rationale:** Easier to test without toolchain setup (curl, Postman, Swagger UI). gRPC adds Protobuf compilation complexity for no benefit at this scale.  
**Trade-off accepted:** gRPC would offer stronger contracts and streaming — acceptable loss for a library CRUD service.

---

## ADR-002: Single Monolithic Service

**Decision:** One Python service, one PostgreSQL database, one Next.js frontend.  
**Rationale:** The domain is small and cohesive. Microservices would introduce network overhead, distributed transaction complexity, and deployment difficulty with zero benefit at this scale.  
**Trade-off accepted:** If the library grows to multiple branches or domains, service decomposition would be the next step.

---

## ADR-003: Soft Deletes
**Decision:** Books and members are never hard-deleted — a `deleted_at` timestamp marks them inactive.  
**Rationale:** A deleted member may have historical loan records. A deleted book may appear in past borrow history. Hard deletes would orphan loan records or require cascading deletes that destroy audit history.  
**Trade-off accepted:** Soft deletes require `WHERE deleted_at IS NULL` filters on every active-record query. Mitigated with partial indexes.

---

## ADR-004: Append-Only Loan Histo
**Decision:** The `loans` table is append-only. Each borrow creates a new row; returning a book updates `returned_at` on that row. No loan record is ever deleted.  
**Rationale:** Full audit trail of all borrowing activity. Enables queries like "how many times was this book borrowed?" and "what is a member's full borrow history?".  
**Trade-off accepted:** Table grows unbounded over time — acceptable for a neighborhood library at expected scale.

---

## ADR-005: Database-Level Concurrency Lock on Borrow
**Decision:** Use `SELECT ... FOR UPDATE` on the book row when processing a borrow request.  
**Rationale:** Without a DB-level lock, two simultaneous borrow requests for the same book can both see it as available and both succeed — a classic race condition. The lock serializes access at the DB level, not the application level.  
**Trade-off accepted:** Slightly reduced borrow throughput under high concurrency — irrelevant at neighborhood library scale.

---

## ADR-006: Single Physical Copy Model (Default)
**Decision:** Each `books` row has a `total_copies` integer field. Active loan count is compared against it at borrow time. Multiple physical copies of a title are not tracked as individual rows.  
**Rationale:** Simpler schema without a `book_copies` join table. Meets requirements for the described scale.  
**Trade-off accepted:** Cannot track which specific physical copy a member has. A `book_copies` normalization layer can be added later without breaking the API contract.

---

## ADR-007: No Authentication (Trusted Call)
**Decision:** No auth for now. All API callers are treated as trusted staff.  
**Rationale:** Not specified in requirements. Adding JWT auth is a 2-hour addition that can be layered on top of the existing route structure without schema changes.  
**Trade-off accepted:** API is open. Documented as a known gap in the README. Route structure is auth-middleware-ready.

---

## ADR-008: API Versioning from Day One

**Decision:** All routes prefixed with `/api/v1/`.  
**Rationale:** Zero cost to add now. Avoids a painful migration later if the API is consumed by external clients or a mobile app.  
**Trade-off accepted:** Slightly more verbose URLs — trivial.
