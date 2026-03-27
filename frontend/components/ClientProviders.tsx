"use client";

import { ToastProvider } from "@/components/ui/ToastProvider";

export function ClientProviders({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}
