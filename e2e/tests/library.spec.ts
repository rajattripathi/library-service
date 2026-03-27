/**
 * Library Service — End-to-End Tests
 *
 * Prerequisites (before running):
 *   docker compose up -d        (full stack running)
 *   npm install                 (from this e2e/ folder)
 *   npx playwright install chromium
 *
 * Run:
 *   npm test
 */

import { test, expect, Page } from "@playwright/test";

const RUN = Date.now();
const BOOK_TITLE = `Test Book ${RUN}`;
const BOOK_AUTHOR = `Test Author ${RUN}`;
const MEMBER_NAME = `Test Member ${RUN}`;
const MEMBER_EMAIL = `member${RUN}@test.com`;

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function apiGet(page: Page, path: string) {
  const res = await page.request.get(`http://localhost:8000${path}`);
  return { status: res.status(), body: await res.json() };
}

async function apiPost(page: Page, path: string, body: object) {
  const res = await page.request.post(`http://localhost:8000${path}`, { data: body });
  return { status: res.status(), body: await res.json() };
}

// ─── API: Books ───────────────────────────────────────────────────────────────

test.describe("API: Books", () => {
  test("creates a book and retrieves it", async ({ page }) => {
    const { status, body } = await apiPost(page, "/api/v1/books", {
      title: BOOK_TITLE,
      author: BOOK_AUTHOR,
      total_copies: 2,
    });
    expect(status).toBe(201);
    expect(body.title).toBe(BOOK_TITLE);
    expect(body.available_copies).toBe(2);

    const { body: fetched } = await apiGet(page, `/api/v1/books/${body.id}`);
    expect(fetched.id).toBe(body.id);
  });

  test("rejects duplicate ISBN", async ({ page }) => {
    const isbn = `${1000000000 + (RUN % 9000000000)}`; // valid 10-digit ISBN
    await apiPost(page, "/api/v1/books", { title: "A", author: "B", isbn });
    const { status, body } = await apiPost(page, "/api/v1/books", { title: "C", author: "D", isbn });
    expect(status).toBe(409);
    expect(body.error.code).toBe("DUPLICATE_ISBN");
  });

  test("rejects invalid ISBN format", async ({ page }) => {
    const { status, body } = await apiPost(page, "/api/v1/books", {
      title: "Bad",
      author: "Author",
      isbn: "12345",
    });
    expect(status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });
});

// ─── API: Members ─────────────────────────────────────────────────────────────

test.describe("API: Members", () => {
  test("creates a member and retrieves them", async ({ page }) => {
    const { status, body } = await apiPost(page, "/api/v1/members", {
      name: MEMBER_NAME,
      email: MEMBER_EMAIL,
    });
    expect(status).toBe(201);
    expect(body.email).toBe(MEMBER_EMAIL);

    const { body: fetched } = await apiGet(page, `/api/v1/members/${body.id}`);
    expect(fetched.id).toBe(body.id);
  });

  test("rejects duplicate email", async ({ page }) => {
    const { status, body } = await apiPost(page, "/api/v1/members", {
      name: "Dup",
      email: MEMBER_EMAIL,
    });
    expect(status).toBe(409);
    expect(body.error.code).toBe("DUPLICATE_EMAIL");
  });
});

// ─── API: Borrow & Return ─────────────────────────────────────────────────────
// Uses beforeAll to create its own book + member — no cross-describe shared state.

test.describe("API: Borrow & Return", () => {
  let bookId: number;
  let memberId: number;
  let loanId: number;

  test.beforeAll(async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();

    const { body: book } = await apiPost(page, "/api/v1/books", {
      title: `Borrow Test Book ${RUN}`,
      author: "Tester",
      total_copies: 2,
    });
    bookId = book.id;

    const { body: member } = await apiPost(page, "/api/v1/members", {
      name: `Borrow Test Member ${RUN}`,
      email: `borrow${RUN}@test.com`,
    });
    memberId = member.id;

    await page.close();
    await ctx.close();
  });

  test("borrows a book successfully", async ({ page }) => {
    const { status, body } = await apiPost(page, "/api/v1/loans", {
      book_id: bookId,
      member_id: memberId,
    });
    expect(status).toBe(201);
    expect(body.status).toBe("active");
    loanId = body.id;
  });

  test("rejects borrow when no copies available", async ({ page }) => {
    // book has total_copies=2; 1 borrowed above — borrow the second,
    // then the third attempt should fail with 409.
    await apiPost(page, "/api/v1/loans", { book_id: bookId, member_id: memberId });
    const { status, body } = await apiPost(page, "/api/v1/loans", {
      book_id: bookId,
      member_id: memberId,
    });
    expect(status).toBe(409);
    expect(body.error.code).toBe("BOOK_NOT_AVAILABLE");
  });

  test("returns a book successfully", async ({ page }) => {
    const res = await page.request.post(
      `http://localhost:8000/api/v1/loans/${loanId}/return`,
      { headers: AUTH }
    );
    expect(res.status()).toBe(200);
    const loan = await res.json();
    expect(loan.status).toBe("returned");
    expect(loan.returned_at).not.toBeNull();
  });

  test("rejects double-return", async ({ page }) => {
    const res = await page.request.post(
      `http://localhost:8000/api/v1/loans/${loanId}/return`,
      { headers: AUTH }
    );
    expect(res.status()).toBe(409);
    const body = await res.json();
    expect(body.error.code).toBe("ALREADY_RETURNED");
  });
});

// ─── UI smoke tests ───────────────────────────────────────────────────────────

test.describe("UI: Dashboard", () => {
  test("shows 4 stat cards", async ({ page }) => {
    await page.goto("/");
    // Target the stat card labels specifically (p.text-sm.text-gray-500)
    await expect(page.locator("p.text-sm.text-gray-500", { hasText: "Total Books" })).toBeVisible();
    await expect(page.locator("p.text-sm.text-gray-500", { hasText: "Members" })).toBeVisible();
    await expect(page.locator("p.text-sm.text-gray-500", { hasText: "Active Loans" })).toBeVisible();
    await expect(page.locator("p.text-sm.text-gray-500", { hasText: "Overdue" })).toBeVisible();
  });
});

test.describe("UI: Add Book form", () => {
  test("submits and redirects to book detail", async ({ page }) => {
    await page.goto("/books/new");
    await page.fill('[name="title"]', `UI Book ${RUN}`);
    await page.fill('[name="author"]', "UI Author");
    await page.fill('[name="total_copies"]', "1");
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/books\/\d+/);
    await expect(page.getByText(`UI Book ${RUN}`)).toBeVisible();
  });

  test("shows error for invalid ISBN", async ({ page }) => {
    await page.goto("/books/new");
    await page.fill('[name="title"]', "Bad ISBN Book");
    await page.fill('[name="author"]', "Someone");
    await page.fill('[name="isbn"]', "12345");
    await page.click('button[type="submit"]');
    await expect(page.locator("text=ISBN")).toBeVisible();
    expect(page.url()).toContain("/books/new");
  });
});

test.describe("UI: Add Member form", () => {
  test("submits and redirects to member detail", async ({ page }) => {
    await page.goto("/members/new");
    await page.fill('[name="name"]', `UI Member ${RUN}`);
    await page.fill('[name="email"]', `ui${RUN}@test.com`);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/members\/\d+/);
    await expect(page.getByText(`UI Member ${RUN}`)).toBeVisible();
  });
});

test.describe("UI: Loans list", () => {
  test("loans page loads with filter tabs", async ({ page }) => {
    await page.goto("/loans");
    await expect(page.getByRole("heading", { name: "Loans" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Active" })).toBeVisible();
  });
});
