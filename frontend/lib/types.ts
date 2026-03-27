// Shared TypeScript types matching backend Pydantic schemas

export type LoanStatus = "active" | "returned" | "overdue";

export interface Book {
  id: number;
  title: string;
  author: string;
  isbn: string | null;
  genre: string | null;
  published_year: number | null;
  total_copies: number;
  available_copies: number;
  created_at: string;
  updated_at: string;
}

export interface Member {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  joined_at: string;
  created_at: string;
  updated_at: string;
}

export interface Loan {
  id: number;
  book_id: number;
  member_id: number;
  borrowed_at: string;
  due_at: string;
  returned_at: string | null;
  status: LoanStatus;
}

export interface LoanDetail extends Loan {
  book_title: string;
  book_author: string;
  member_name: string;
  member_email: string;
}

export interface Pagination {
  page: number;
  size: number;
  total: number;
  pages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: Pagination;
}

// Request bodies
export interface BookCreate {
  title: string;
  author: string;
  isbn?: string;
  genre?: string;
  published_year?: number;
  total_copies?: number;
}

export interface BookUpdate {
  title?: string;
  author?: string;
  isbn?: string;
  genre?: string;
  published_year?: number;
  total_copies?: number;
}

export interface MemberCreate {
  name: string;
  email: string;
  phone?: string;
}

export interface MemberUpdate {
  name?: string;
  email?: string;
  phone?: string;
}

export interface LoanCreate {
  book_id: number;
  member_id: number;
}
