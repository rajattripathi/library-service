"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBook } from "@/lib/api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";

export default function NewBookPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const fd = new FormData(e.currentTarget);

    try {
      const book = await createBook({
        title: fd.get("title") as string,
        author: fd.get("author") as string,
        isbn: (fd.get("isbn") as string) || undefined,
        genre: (fd.get("genre") as string) || undefined,
        published_year: fd.get("published_year") ? Number(fd.get("published_year")) : undefined,
        total_copies: Number(fd.get("total_copies") ?? 1),
      });
      router.push(`/books/${book.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create book.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold mb-6">Add Book</h1>
      {error && <div className="mb-4"><ErrorMessage message={error} /></div>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 bg-white rounded-lg border p-6 shadow-sm">
        <Input id="title" name="title" label="Title *" required />
        <Input id="author" name="author" label="Author *" required />
        <Input id="isbn" name="isbn" label="ISBN" />
        <Input id="genre" name="genre" label="Genre" />
        <Input id="published_year" name="published_year" label="Published Year" type="number" min={1000} max={2100} />
        <Input id="total_copies" name="total_copies" label="Number of Copies" type="number" min={1} defaultValue="1" />
        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={loading}>{loading ? "Saving…" : "Add Book"}</Button>
          <Button type="button" variant="secondary" onClick={() => router.back()}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
