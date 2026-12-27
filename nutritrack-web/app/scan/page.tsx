"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../components/AuthProvider";

// Strip the "data:image/...;base64," prefix — proxy wants raw base64.
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

export default function ScanPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setError(null);
  }

  async function scan() {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const imageBase64 = await fileToBase64(file);
      const res = await fetch("/api/vision/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, userId: user?.uid ?? "anonymous" }),
      });
      if (!res.ok) throw new Error(`Scan failed (${res.status})`);
      const data = await res.json();
      sessionStorage.setItem("nutritrack:lastScan", JSON.stringify(data));
      router.push("/result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Scan your fridge</h1>
      <label className="block cursor-pointer rounded border-2 border-dashed border-black/25 dark:border-white/25 p-8 text-center hover:bg-black/5 dark:hover:bg-white/5">
        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={onPick}
          className="hidden"
        />
        {preview ? (
          // eslint disabled by scaffold; plain img is fine for a local preview.
          <img
            src={preview}
            alt="preview"
            className="mx-auto max-h-64 rounded"
          />
        ) : (
          <span className="text-black/60 dark:text-white/60">
            Tap to take a photo or upload an image
          </span>
        )}
      </label>
      <button
        onClick={scan}
        disabled={!file || busy}
        className="w-full rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:opacity-50"
      >
        {busy ? "Analyzing…" : "Get recipe"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </section>
  );
}
