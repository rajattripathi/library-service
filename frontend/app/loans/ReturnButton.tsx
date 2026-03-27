"use client";

import { useState } from "react";
import { returnBook } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";

export default function ReturnButton({ loanId }: { loanId: number }) {
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  async function handleReturn() {
    setLoading(true);
    try {
      await returnBook(loanId);
      showToast("Book returned successfully!");
      // Brief pause so the toast is visible before navigation
      setTimeout(() => {
        const url = new URL(window.location.href);
        url.searchParams.set("_t", Date.now().toString());
        window.location.href = url.toString();
      }, 1200);
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to return book.",
        "error"
      );
      setLoading(false);
    }
  }

  return (
    <Button size="sm" variant="secondary" onClick={handleReturn} disabled={loading}>
      {loading ? "Returning…" : "Return"}
    </Button>
  );
}
