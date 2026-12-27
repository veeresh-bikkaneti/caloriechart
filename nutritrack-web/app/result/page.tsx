"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

// Matches vision-proxy ScanResponse shape.
type Food = {
  name: string;
  quantity: string;
  protein: number;
  carbs: number;
  fat: number;
};
type ScanResult = {
  detectedFoods: Food[];
  suggestedRecipe: {
    name: string;
    ingredients: string[];
    instructions: string;
    totalCost: string;
    macros: { protein: number; carbs: number; fat: number };
  };
};

export default function ResultPage() {
  const [data, setData] = useState<ScanResult | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("nutritrack:lastScan");
    if (raw) setData(JSON.parse(raw));
  }, []);

  if (!data) {
    return (
      <section className="space-y-4">
        <p>No scan yet.</p>
        <Link href="/scan" className="text-green-600 hover:underline">
          Scan your fridge
        </Link>
      </section>
    );
  }

  const { detectedFoods, suggestedRecipe: r } = data;

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{r.name}</h1>
        <p className="text-sm text-black/60 dark:text-white/60">
          Est. cost {r.totalCost} · {r.macros.protein}p / {r.macros.carbs}c /{" "}
          {r.macros.fat}f
        </p>
      </div>

      <div>
        <h2 className="font-semibold mb-1">Ingredients</h2>
        <ul className="list-disc pl-5 space-y-0.5">
          {r.ingredients.map((i, idx) => (
            <li key={idx}>{i}</li>
          ))}
        </ul>
      </div>

      <div>
        <h2 className="font-semibold mb-1">Instructions</h2>
        <p className="whitespace-pre-line">{r.instructions}</p>
      </div>

      {detectedFoods?.length > 0 && (
        <div>
          <h2 className="font-semibold mb-1">Detected in your fridge</h2>
          <ul className="text-sm space-y-0.5">
            {detectedFoods.map((f, idx) => (
              <li key={idx}>
                {f.name} — {f.quantity}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Link href="/scan" className="text-green-600 hover:underline">
        Scan again
      </Link>
    </section>
  );
}
