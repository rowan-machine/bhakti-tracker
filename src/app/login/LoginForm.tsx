"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function LoginForm() {
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setMessage("");

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });

    const data = await res.json().catch(() => ({ error: "Network error" }));

    if (!res.ok) {
      setStatus("error");
      setMessage(data.error || "Could not sign in");
      return;
    }

    const from = searchParams.get("from") || "/";
    router.replace(from);
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-stone-50 dark:bg-stone-950">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-6 bg-white dark:bg-stone-900 rounded-2xl p-8 shadow-sm border border-stone-200 dark:border-stone-800"
      >
        <h1 className="text-2xl font-semibold text-emerald-900 dark:text-emerald-100 text-center">
          Bhakti Balance
        </h1>
        <p className="text-center text-stone-600 dark:text-stone-400 text-sm">
          Private personal tracker
        </p>

        <label className="block">
          <span className="sr-only">Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoComplete="current-password"
            className="w-full min-h-11 px-4 py-3 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 text-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </label>

        {status === "error" && (
          <p className="text-center text-amber-700 dark:text-amber-300 text-sm" role="alert">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={status === "loading" || password.length === 0}
          className="w-full min-h-11 px-4 py-3 rounded-xl bg-emerald-800 text-white font-medium text-lg active:bg-emerald-900 disabled:opacity-50"
        >
          {status === "loading" ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}
