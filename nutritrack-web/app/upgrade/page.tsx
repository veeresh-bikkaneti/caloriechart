"use client";

import { useState } from "react";
import { useAuth } from "../components/AuthProvider";

// Paywall. Styling only for Phase 2 — Stripe checkout is stubbed and wired in
// Phase 3. The button hits /api/stripe/checkout and follows the returned url.
export default function UpgradePage() {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function subscribe() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user?.uid ?? "anonymous" }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else setError(data.message || "Checkout not available yet (Phase 3).");
    } catch {
      setError("Checkout not available yet (Phase 3).");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="max-w-sm mx-auto space-y-6 text-center">
      <h1 className="text-2xl font-semibold">NutriTrack Pro</h1>
      <div className="rounded-lg border border-black/15 dark:border-white/20 p-6 space-y-3">
        <p className="text-4xl font-bold">
          $14.99<span className="text-base font-normal">/mo</span>
        </p>
        <ul className="text-left text-sm space-y-1">
          <li>✓ Unlimited fridge scans</li>
          <li>✓ Saved recipes &amp; history</li>
          <li>✓ Macro tracking</li>
        </ul>
        <button
          onClick={subscribe}
          disabled={busy}
          className="w-full rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:opacity-50"
        >
          {busy ? "…" : "Subscribe"}
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </section>
  );
}
