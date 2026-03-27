import type {
  Book,
  BookCreate,
  BookUpdate,
  Loan,
  LoanCreate,
  LoanDetail,
  Member,
  MemberCreate,
  MemberUpdate,
  PaginatedResponse,
} from "./types";

// Server Components / Route Handlers running inside Docker → direct backend URL.
// Client Components in the browser → relative URLs (/api/v1/*) so requests go
// through the Next.js proxy at app/api/v1/[...path]/route.ts, avoiding CORS.
const BASE_URL =
  typeof window === "undefined"
    ? (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000")
    : ""; // empty = relative, resolved against current origin by the browser

// The API key is only needed on the server side. The proxy injects it for browser requests.
const API_KEY =
  typeof window === "undefined" ? (process.env.API_KEY ?? "") : "";

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(API_KEY ? { "X-API-Key": API_KEY } : {}),
    },
    cache: "no-store",
    ...options,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message = body?.error?.detail ?? body?.error?.message ?? `Request failed: ${res.status}`;
    throw new Error(message);
  }

  // 204 No Content
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// ── Books ──────────────────────────────────────────────────────────────────

export function getBooks(params?: {
  page?: number;
  size?: number;
  search?: string;
  author?: string;
  genre?: string;
  available?: boolean;
}): Promise<PaginatedResponse<Book>> {
  const q = new URLSearchParams();
  if (params?.page) q.set("page", String(params.page));
  if (params?.size) q.set("size", String(params.size));
  if (params?.search) q.set("search", params.search);
  if (params?.author) q.set("author", params.author);
  if (params?.genre) q.set("genre", params.genre);
  if (params?.available !== undefined) q.set("available", String(params.available));
  return request(`/api/v1/books?${q}`);
}

export function getBook(id: number): Promise<Book> {
  return request(`/api/v1/books/${id}`);
}

export function createBook(data: BookCreate): Promise<Book> {
  return request("/api/v1/books", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateBook(id: number, data: BookUpdate): Promise<Book> {
  return request(`/api/v1/books/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteBook(id: number): Promise<void> {
  return request(`/api/v1/books/${id}`, { method: "DELETE" });
}

export function getBookLoans(
  id: number,
  params?: { page?: number; size?: number }
): Promise<PaginatedResponse<LoanDetail>> {
  const q = new URLSearchParams();
  if (params?.page) q.set("page", String(params.page));
  if (params?.size) q.set("size", String(params.size));
  return request(`/api/v1/books/${id}/loans?${q}`);
}

// ── Members ────────────────────────────────────────────────────────────────

export function getMembers(params?: {
  page?: number;
  size?: number;
}): Promise<PaginatedResponse<Member>> {
  const q = new URLSearchParams();
  if (params?.page) q.set("page", String(params.page));
  if (params?.size) q.set("size", String(params.size));
  return request(`/api/v1/members?${q}`);
}

export function getMember(id: number): Promise<Member> {
  return request(`/api/v1/members/${id}`);
}

export function createMember(data: MemberCreate): Promise<Member> {
  return request("/api/v1/members", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateMember(id: number, data: MemberUpdate): Promise<Member> {
  return request(`/api/v1/members/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteMember(id: number): Promise<void> {
  return request(`/api/v1/members/${id}`, { method: "DELETE" });
}

export function getMemberLoans(
  id: number,
  params?: { page?: number; size?: number }
): Promise<PaginatedResponse<LoanDetail>> {
  const q = new URLSearchParams();
  if (params?.page) q.set("page", String(params.page));
  if (params?.size) q.set("size", String(params.size));
  return request(`/api/v1/members/${id}/loans?${q}`);
}

// ── Loans ──────────────────────────────────────────────────────────────────

export function getLoans(params?: {
  page?: number;
  size?: number;
  member_id?: number;
  book_id?: number;
  status?: string;
}): Promise<PaginatedResponse<LoanDetail>> {
  const q = new URLSearchParams();
  if (params?.page) q.set("page", String(params.page));
  if (params?.size) q.set("size", String(params.size));
  if (params?.member_id) q.set("member_id", String(params.member_id));
  if (params?.book_id) q.set("book_id", String(params.book_id));
  if (params?.status) q.set("status", params.status);
  return request(`/api/v1/loans?${q}`);
}

export function borrowBook(data: LoanCreate): Promise<Loan> {
  return request("/api/v1/loans", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function returnBook(loanId: number): Promise<Loan> {
  return request(`/api/v1/loans/${loanId}/return`, { method: "POST" });
}
