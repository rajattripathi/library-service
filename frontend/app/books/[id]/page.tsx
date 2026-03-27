import { getBook, getBookLoans } from "@/lib/api";
import { Badge } from "@/components/ui/Badge";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import type { LoanStatus } from "@/lib/types";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function BookDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const id = Number(params.id);
  const [book, loansRes] = await Promise.all([
    getBook(id).catch(() => null),
    getBookLoans(id, { size: 10 }).catch(() => null),
  ]);

  if (!book) notFound();

  return (
    <div className="max-w-3xl">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{book.title}</h1>
          <p className="text-gray-500 mt-1">{book.author}</p>
        </div>
        <Link href="/books">
          <Button variant="secondary" size="sm">← Back</Button>
        </Link>
      </div>

      {/* Book details */}
      <div className="bg-white rounded-lg border p-6 shadow-sm mb-6 grid grid-cols-2 gap-4 text-sm">
        {book.isbn && <div><span className="font-medium">ISBN:</span> {book.isbn}</div>}
        {book.genre && <div><span className="font-medium">Genre:</span> {book.genre}</div>}
        {book.published_year && <div><span className="font-medium">Year:</span> {book.published_year}</div>}
        <div>
          <span className="font-medium">Available:</span>{" "}
          <Badge variant={book.available_copies > 0 ? "active" : "overdue"}>
            {book.available_copies} / {book.total_copies} copies
          </Badge>
        </div>
      </div>

      {/* Loan history */}
      <h2 className="text-lg font-semibold mb-3">Loan History</h2>
      <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {["Member", "Borrowed", "Due", "Returned", "Status"].map((h) => (
                <th key={h} className="px-4 py-3 text-left font-medium text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {!loansRes?.data.length && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-400">No loan history.</td></tr>
            )}
            {loansRes?.data.map((loan) => (
              <tr key={loan.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link href={`/members/${loan.member_id}`} className="text-blue-600 hover:underline">
                    {loan.member_name}
                  </Link>
                </td>
                <td className="px-4 py-3">{new Date(loan.borrowed_at).toLocaleDateString()}</td>
                <td className="px-4 py-3">{new Date(loan.due_at).toLocaleDateString()}</td>
                <td className="px-4 py-3">{loan.returned_at ? new Date(loan.returned_at).toLocaleDateString() : "—"}</td>
                <td className="px-4 py-3">
                  <Badge variant={loan.status as LoanStatus}>{loan.status}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
