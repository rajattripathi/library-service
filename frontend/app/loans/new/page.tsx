"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { borrowBook, getBooks, getMembers } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import type { Book, Member } from "@/lib/types";

export default function NewLoanPage() {
  const router = useRouter();
  const [books, setBooks] = useState<Book[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      getBooks({ size: 100, available: true }),
      getMembers({ size: 100 }),
    ]).then(([b, m]) => {
      setBooks(b.data);
      setMembers(m.data);
    });
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await borrowBook({
        book_id: Number(fd.get("book_id")),
        member_id: Number(fd.get("member_id")),
      });
      router.push("/loans");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to borrow book.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold mb-6">Borrow a Book</h1>
      {error && <div className="mb-4"><ErrorMessage message={error} /></div>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 bg-white rounded-lg border p-6 shadow-sm">
        <div className="flex flex-col gap-1">
          <label htmlFor="book_id" className="text-sm font-medium text-gray-700">Book (available copies only) *</label>
          <select
            id="book_id"
            name="book_id"
            required
            className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Select a book…</option>
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title} — {b.author} ({b.available_copies} available)
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="member_id" className="text-sm font-medium text-gray-700">Member *</label>
          <select
            id="member_id"
            name="member_id"
            required
            className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Select a member…</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.name} — {m.email}</option>
            ))}
          </select>
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={loading}>{loading ? "Processing…" : "Borrow Book"}</Button>
          <Button type="button" variant="secondary" onClick={() => router.back()}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
