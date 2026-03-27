import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { ClientProviders } from "@/components/ClientProviders";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Neighborhood Library",
  description: "Library management system",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.className}>
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        <ClientProviders>
          <Navbar />
          <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
        </ClientProviders>
      </body>
    </html>
  );
}
