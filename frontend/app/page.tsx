import { getBooks, getMembers, getLoans } from "@/lib/api";
import Link from "next/link";

export const dynamic = "force-dynamic";

function BookIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path d="M11.25 4.533A9.707 9.707 0 006 3a9.735 9.735 0 00-3.25.555.75.75 0 00-.5.707v14.25a.75.75 0 001 .707A8.237 8.237 0 016 18.75c1.995 0 3.823.707 5.25 1.886V4.533zM12.75 20.636A8.214 8.214 0 0118 18.75c.966 0 1.89.166 2.75.47a.75.75 0 001-.708V4.262a.75.75 0 00-.5-.707A9.735 9.735 0 0018 3a9.707 9.707 0 00-5.25 1.533v16.103z" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path d="M4.5 6.375a4.125 4.125 0 118.25 0 4.125 4.125 0 01-8.25 0zM14.25 8.625a3.375 3.375 0 116.75 0 3.375 3.375 0 01-6.75 0zM1.5 19.125a7.125 7.125 0 0114.25 0v.003l-.001.119a.75.75 0 01-.363.63 13.067 13.067 0 01-6.761 1.873c-2.472 0-4.786-.684-6.76-1.873a.75.75 0 01-.364-.63l-.001-.122zM17.25 19.128l-.001.144a2.25 2.25 0 01-.233.96 10.088 10.088 0 005.06-1.01.75.75 0 00.42-.643 4.875 4.875 0 00-6.957-4.611 8.586 8.586 0 011.71 5.157v.003z" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM12.75 6a.75.75 0 00-1.5 0v6c0 .414.336.75.75.75h4.5a.75.75 0 000-1.5h-3.75V6z" clipRule="evenodd" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path fillRule="evenodd" d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z" clipRule="evenodd" />
    </svg>
  );
}

export default async function DashboardPage() {
  const [books, members, activeLoans, overdueLoans] = await Promise.all([
    getBooks({ size: 1 }),
    getMembers({ size: 1 }),
    getLoans({ size: 1, status: "active" }),
    getLoans({ size: 1, status: "overdue" }),
  ]);

  const cards = [
    { label: "Total Books", value: books.pagination.total, href: "/books", color: "text-blue-600", bg: "bg-blue-50", icon: <BookIcon /> },
    { label: "Members", value: members.pagination.total, href: "/members", color: "text-green-600", bg: "bg-green-50", icon: <UsersIcon /> },
    { label: "Active Loans", value: activeLoans.pagination.total, href: "/loans?status=active", color: "text-yellow-600", bg: "bg-yellow-50", icon: <ClockIcon /> },
    { label: "Overdue", value: overdueLoans.pagination.total, href: "/loans?status=overdue", color: "text-red-600", bg: "bg-red-50", icon: <AlertIcon /> },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Neighborhood Library — at a glance</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
        {cards.map(({ label, value, href, color, bg, icon }) => (
          <Link
            key={label}
            href={href}
            className="rounded-xl border bg-white p-5 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5"
          >
            <div className={`inline-flex items-center justify-center rounded-lg p-2 mb-3 ${bg} ${color}`}>
              {icon}
            </div>
            <p className="text-sm text-gray-500 font-medium">{label}</p>
            <p className={`text-3xl font-bold mt-0.5 ${color}`}>{value}</p>
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">Quick Actions</h2>
      <div className="grid sm:grid-cols-3 gap-4">
        <Link href="/books/new" className="group rounded-xl border-2 border-blue-200 bg-white p-5 hover:bg-blue-50 hover:border-blue-400 transition-all">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-2xl">📖</span>
            <p className="font-semibold text-blue-700 group-hover:text-blue-800">Add Book</p>
          </div>
          <p className="text-sm text-gray-500">Register a new title in the catalog</p>
        </Link>
        <Link href="/members/new" className="group rounded-xl border-2 border-green-200 bg-white p-5 hover:bg-green-50 hover:border-green-400 transition-all">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-2xl">👤</span>
            <p className="font-semibold text-green-700 group-hover:text-green-800">Add Member</p>
          </div>
          <p className="text-sm text-gray-500">Register a new library member</p>
        </Link>
        <Link href="/loans/new" className="group rounded-xl border-2 border-yellow-200 bg-white p-5 hover:bg-yellow-50 hover:border-yellow-400 transition-all">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-2xl">📤</span>
            <p className="font-semibold text-yellow-700 group-hover:text-yellow-800">Borrow Book</p>
          </div>
          <p className="text-sm text-gray-500">Record a new borrowing transaction</p>
        </Link>
      </div>
    </div>
  );
}
