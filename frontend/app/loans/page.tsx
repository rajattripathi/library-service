import { getLoans } from "@/lib/api";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import type { LoanStatus } from "@/lib/types";
import ReturnButton from "./ReturnButton";

export const dynamic = "force-dynamic";

const STATUS_OPTIONS = ["", "active", "overdue", "returned"];

export default async function LoansPage({
  searchParams,
}: {
  searchParams: { page?: string; status?: string; _t?: string };
}) {
  const page = Number(searchParams.page ?? 1);
  const status = searchParams.status ?? "";
  const { data: loans, pagination } = await getLoans({
    page,
    size: 20,
    status: status || undefined,
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Loans</h1>
        <Link href="/loans/new">
          <Button>+ Borrow Book</Button>
        </Link>
      </div>

      {/* Status filter */}
      <div className="mb-4 flex gap-2">
        {STATUS_OPTIONS.map((s) => (
          <a key={s || "all"} href={`/loans${s ? `?status=${s}` : ""}`}>
            <Button
              size="sm"
              variant={status === s ? "primary" : "secondary"}
            >
              {s === "" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
            </Button>
          </a>
        ))}
      </div>

      <div className="rounded-lg border bg-white shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {["Book", "Member", "Borrowed", "Due", "Returned", "Status", ""].map((h) => (
                <th key={h} className="px-4 py-3 text-left font-medium text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {loans.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center">
                  <p className="text-gray-400 mb-3">No loans found{status ? ` with status "${status}"` : ""}.</p>
                  {!status && <a href="/loans/new" className="inline-flex items-center gap-1 rounded-lg bg-yellow-500 px-4 py-2 text-sm font-medium text-white hover:bg-yellow-600 transition-colors">+ Record First Loan</a>}
                </td>
              </tr>
            )}
            {loans.map((loan) => (
              <tr key={loan.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link href={`/books/${loan.book_id}`} className="text-blue-600 hover:underline">{loan.book_title}</Link>
                </td>
                <td className="px-4 py-3">
                  <Link href={`/members/${loan.member_id}`} className="text-blue-600 hover:underline">{loan.member_name}</Link>
                </td>
                <td className="px-4 py-3">{new Date(loan.borrowed_at).toLocaleDateString()}</td>
                <td className="px-4 py-3">{new Date(loan.due_at).toLocaleDateString()}</td>
                <td className="px-4 py-3">{loan.returned_at ? new Date(loan.returned_at).toLocaleDateString() : "—"}</td>
                <td className="px-4 py-3">
                  <Badge variant={loan.status as LoanStatus}>{loan.status}</Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  {loan.status !== "returned" && <ReturnButton loanId={loan.id} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
        <span>{pagination.total} total loans</span>
        <div className="flex gap-2">
          {page > 1 && <Link href={`/loans?page=${page - 1}${status ? `&status=${status}` : ""}`}><Button variant="secondary" size="sm">← Prev</Button></Link>}
          {page < pagination.pages && <Link href={`/loans?page=${page + 1}${status ? `&status=${status}` : ""}`}><Button variant="secondary" size="sm">Next →</Button></Link>}
        </div>
      </div>
    </div>
  );
}
