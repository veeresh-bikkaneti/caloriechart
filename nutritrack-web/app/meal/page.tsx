"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "../components/AuthProvider";
import { Button, Card, FormInput } from "../components/ui";
import { rtdb } from "../lib/firebase";
import { getMealsForDate, addMeal, getSubscriptionStatus } from "../lib/queries";
import {
  Meal,
  MACRO_DEFAULTS,
  SubscriptionTier,
  formatDate,
  canLogMeal,
  getMealLimit,
} from "../lib/types";

export default function MealPage() {
  const { user } = useAuth();
  const [date, setDate] = useState(formatDate());
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);
  const [tier, setTier] = useState<SubscriptionTier>("free");
  const [name, setName] = useState("");
  const [calories, setCalories] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Tier is user-level — fetch once per user, not per date.
  useEffect(() => {
    if (!user) return;
    getSubscriptionStatus(rtdb, user.uid).then((sub) => setTier(sub?.tier ?? "free"));
  }, [user]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    getMealsForDate(rtdb, user.uid, date).then((record) => {
      setMeals(record ? Object.values(record) : []);
      setLoading(false);
    });
  }, [user, date]);

  if (!user) {
    return (
      <section className="space-y-4">
        <p>Please log in to manage your meals.</p>
      </section>
    );
  }

  const totalCalories = meals.reduce((sum, m) => sum + m.calories, 0);
  const quotaReached = !canLogMeal(tier, meals.length);

  async function handleAddMeal(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !name || !calories) return;

    const meal: Meal = {
      id: crypto.randomUUID(),
      name,
      date,
      timestamp: Date.now(),
      calories: Number(calories),
      macros: MACRO_DEFAULTS,
      source: "manual",
      createdAt: 0,
      updatedAt: 0,
    };

    setSubmitting(true);
    setError(null);
    try {
      await addMeal(rtdb, user.uid, meal);
      setMeals((prev) => [...prev, meal]);
      setName("");
      setCalories("");
    } catch {
      setError("Could not save meal. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold mb-2">Your Meals</h1>
        <p className="text-black/60 dark:text-white/60">
          Log and track your daily meals and nutrition.
        </p>
      </div>

      <Card variant="elevated" className="flex items-center justify-between">
        <div>
          <p className="text-sm text-black/60 dark:text-white/60">Total for the day</p>
          <p className="text-3xl font-bold">{totalCalories} cal</p>
        </div>
        <FormInput
          type="date"
          label="Date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-auto"
        />
      </Card>

      {quotaReached && (
        <div className="rounded-lg border-2 border-amber-500 bg-amber-50 dark:bg-amber-950/20 p-4 text-sm font-semibold text-amber-700 dark:text-amber-400">
          Free tier limit reached. Upgrade to add more.
        </div>
      )}

      <form onSubmit={handleAddMeal} className="space-y-4 p-6 rounded-lg border border-black/10 dark:border-white/15 bg-black/2 dark:bg-white/5">
        <h3 className="font-semibold">Log a Meal</h3>
        <FormInput
          label="Meal name"
          placeholder="Breakfast"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <FormInput
          type="number"
          label="Calories"
          placeholder="300"
          value={calories}
          onChange={(e) => setCalories(e.target.value)}
          required
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" fullWidth disabled={submitting}>
          {submitting ? "Saving…" : "Save Meal"}
        </Button>
      </form>

      <div className="space-y-4">
        <h2 className="font-semibold">
          Meals · {meals.length} / {getMealLimit(tier) === Infinity ? "∞" : getMealLimit(tier)}
        </h2>
        {loading ? (
          <p className="text-black/60 dark:text-white/60">Loading…</p>
        ) : meals.length > 0 ? (
          <div className="space-y-3">
            {meals.map((meal) => (
              <div
                key={meal.id}
                className="rounded-lg border border-black/10 dark:border-white/15 p-4 flex items-center justify-between"
              >
                <div>
                  <h3 className="font-semibold">{meal.name}</h3>
                  <p className="text-xs text-black/60 dark:text-white/60">
                    {new Date(meal.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <p className="font-semibold text-green-600">{meal.calories} cal</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-black/60 dark:text-white/60 text-center py-8">
            No meals logged yet for this day.
          </p>
        )}
      </div>

      <div className="text-center pt-4 border-t border-black/10 dark:border-white/15">
        <p className="text-sm text-black/60 dark:text-white/60 mb-2">
          Need recipe ideas?
        </p>
        <Link href="/scan" className="text-green-600 font-semibold hover:underline">
          Scan your fridge for suggestions
        </Link>
      </div>
    </section>
  );
}
