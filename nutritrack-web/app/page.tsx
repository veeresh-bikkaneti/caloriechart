"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "./components/AuthProvider";

export default function Home() {
  const { user, loading, signUp, signIn } = useAuth();
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <p>Loading…</p>;

  // Logged-in dashboard.
  if (user) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold">
          Welcome, {user.displayName || user.email || "there"}
        </h1>
        <p className="text-black/70 dark:text-white/70">
          Snap a photo of your fridge and get a recipe.
        </p>
        <Link
          href="/scan"
          className="inline-block rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700"
        >
          Scan my fridge
        </Link>
      </section>
    );
  }

  // Auth form. Trust boundary: catch surfaces mock-key failures as a message.
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "signup") await signUp(name, email, password);
      else await signIn(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="max-w-sm mx-auto space-y-4">
      <h1 className="text-2xl font-semibold">
        {mode === "signup" ? "Create your account" : "Welcome back"}
      </h1>
      <form onSubmit={submit} className="space-y-3">
        {mode === "signup" && (
          <input
            className="w-full rounded border border-black/20 dark:border-white/25 bg-transparent px-3 py-2"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        )}
        <input
          className="w-full rounded border border-black/20 dark:border-white/25 bg-transparent px-3 py-2"
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          className="w-full rounded border border-black/20 dark:border-white/25 bg-transparent px-3 py-2"
          type="password"
          placeholder="Password (6+ chars)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:opacity-50"
        >
          {busy ? "…" : mode === "signup" ? "Sign up" : "Log in"}
        </button>
      </form>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        onClick={() => {
          setMode(mode === "signup" ? "login" : "signup");
          setError(null);
        }}
        className="text-sm text-black/60 dark:text-white/60 hover:underline"
      >
        {mode === "signup"
          ? "Already have an account? Log in"
          : "Need an account? Sign up"}
      </button>
    </section>
  );
}
