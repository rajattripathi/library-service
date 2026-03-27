"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createMember } from "@/lib/api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";

export default function NewMemberPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      const member = await createMember({
        name: fd.get("name") as string,
        email: fd.get("email") as string,
        phone: (fd.get("phone") as string) || undefined,
      });
      router.push(`/members/${member.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create member.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold mb-6">Add Member</h1>
      {error && <div className="mb-4"><ErrorMessage message={error} /></div>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 bg-white rounded-lg border p-6 shadow-sm">
        <Input id="name" name="name" label="Full Name *" required />
        <Input id="email" name="email" label="Email *" type="email" required />
        <Input id="phone" name="phone" label="Phone" type="tel" />
        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={loading}>{loading ? "Saving…" : "Add Member"}</Button>
          <Button type="button" variant="secondary" onClick={() => router.back()}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
