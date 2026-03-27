import { getBooks } from "@/lib/api";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

export default async function BooksPage({
  searchParams,
}: {
  searchParams: { page?: string; search?: string };
}) {
  const page = Number(searchParams.page ?? 1);
  const search = searchParams.search;

  const { data: books, pagination } = await getBooks({ page, size: 20, search });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Books</h1>
        <Link href="/books/new">
          <Button>+ Add Book</Button>
        </Link>
      </div>

      {/* Search */}
      <form className="mb-4 flex gap-2">
        <input
          name="search"
          defaultValue={search}
          placeholder="Search by title..."
          className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
        />
        <Button type="submit" variant="secondary">Search</Button>
      </form>

      {/* Table */}
      <div className="rounded-lg border bg-white shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {["Title", "Author", "Genre", "Copies Available", ""].map((h) => (
                <th key={h} className="px-4 py-3 text-left font-medium text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {books.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center">
                  <p className="text-gray-400 mb-3">No books found in the catalog.</p>
                  <a href="/books/new" className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors">+ Add First Book</a>
                </td>
              </tr>
            )}
            {books.map((book) => (
              <tr key={book.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{book.title}</td>
                <td className="px-4 py-3 text-gray-600">{book.author}</td>
                <td className="px-4 py-3 text-gray-500">{book.genre ?? "—"}</td>
                <td className="px-4 py-3">
                  <Badge variant={book.available_copies > 0 ? "active" : "overdue"}>
                    {book.available_copies} / {book.total_copies}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/books/${book.id}`} className="text-blue-600 hover:underline text-xs">
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
        <span>{pagination.total} total books</span>
        <div className="flex gap-2">
          {page > 1 && (
            <Link href={`/books?page=${page - 1}${search ? `&search=${search}` : ""}`}>
              <Button variant="secondary" size="sm">← Prev</Button>
            </Link>
          )}
          {page < pagination.pages && (
            <Link href={`/books?page=${page + 1}${search ? `&search=${search}` : ""}`}>
              <Button variant="secondary" size="sm">Next →</Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
