import { getMembers } from "@/lib/api";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

export default async function MembersPage({
  searchParams,
}: {
  searchParams: { page?: string };
}) {
  const page = Number(searchParams.page ?? 1);
  const { data: members, pagination } = await getMembers({ page, size: 20 });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Members</h1>
        <Link href="/members/new">
          <Button>+ Add Member</Button>
        </Link>
      </div>

      <div className="rounded-lg border bg-white shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {["Name", "Email", "Phone", "Joined", ""].map((h) => (
                <th key={h} className="px-4 py-3 text-left font-medium text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {members.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center">
                  <p className="text-gray-400 mb-3">No members registered yet.</p>
                  <a href="/members/new" className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 transition-colors">+ Add First Member</a>
                </td>
              </tr>
            )}
            {members.map((m) => (
              <tr key={m.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{m.name}</td>
                <td className="px-4 py-3 text-gray-600">{m.email}</td>
                <td className="px-4 py-3 text-gray-500">{m.phone ?? "—"}</td>
                <td className="px-4 py-3 text-gray-500">{new Date(m.joined_at).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/members/${m.id}`} className="text-blue-600 hover:underline text-xs">View</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
        <span>{pagination.total} total members</span>
        <div className="flex gap-2">
          {page > 1 && <Link href={`/members?page=${page - 1}`}><Button variant="secondary" size="sm">← Prev</Button></Link>}
          {page < pagination.pages && <Link href={`/members?page=${page + 1}`}><Button variant="secondary" size="sm">Next →</Button></Link>}
        </div>
      </div>
    </div>
  );
}
