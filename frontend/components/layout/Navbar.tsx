"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/books", label: "Books" },
  { href: "/members", label: "Members" },
  { href: "/loans", label: "Loans" },
];

export function Navbar() {
  const pathname = usePathname();
  return (
    <nav className="border-b bg-white px-6 py-0 flex items-center gap-1 shadow-sm">
      <Link href="/" className="font-bold text-blue-700 text-base mr-6 py-4 shrink-0">
        📚 Library
      </Link>
      {links.map(({ href, label }) => {
        const active =
          pathname === href || (href !== "/" && pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            className={clsx(
              "text-sm font-medium transition-colors px-3 py-4 border-b-2",
              active
                ? "text-blue-600 border-blue-600"
                : "text-gray-500 border-transparent hover:text-gray-900 hover:border-gray-300"
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
