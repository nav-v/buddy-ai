"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/";

  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password })
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error ?? "Login failed.");
      }

      router.push(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-2xl border border-stroke bg-panel p-6">
        <h1 className="text-xl font-semibold">AI Tutor Login</h1>
        <p className="mt-1 text-sm text-textMuted">Authentication is enabled for this deployment.</p>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Shared password"
          className="mt-4 h-11 w-full rounded-xl border border-stroke bg-card px-3 text-sm outline-none ring-accent transition focus:ring-2"
        />
        {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
        <button
          type="submit"
          disabled={pending}
          className="mt-4 h-11 w-full rounded-xl bg-accent text-sm font-medium text-white disabled:opacity-70"
        >
          {pending ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-canvas p-4">
          <div className="w-full max-w-md rounded-2xl border border-stroke bg-panel p-6 text-sm text-textMuted">
            Loading login...
          </div>
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
