"use client";

import { useEffect, useState } from "react";
import { useAuth } from "../components/AuthProvider";
import { Card, FormInput, StatCard } from "../components/ui";
import { formatDate, getMealLimit, SubscriptionTier } from "../lib/types";

interface DayAnalytics {
  date: string;
  totalCalories: number;
  mealCount: number;
  tier: SubscriptionTier;
}

function lastNDates(n: number): string[] {
  const today = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (n - 1 - i));
    return formatDate(d);
  });
}

async function fetchAnalytics(userId: string, date: string): Promise<DayAnalytics> {
  const res = await fetch(`/api/analytics/${userId}/${date}`);
  if (!res.ok) return { date, totalCalories: 0, mealCount: 0, tier: "free" };
  return res.json();
}

export default function ChartsPage() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(formatDate());
  const [selected, setSelected] = useState<DayAnalytics | null>(null);
  const [week, setWeek] = useState<DayAnalytics[]>([]);
  const [loading, setLoading] = useState(true);

  // Past 7 days for the bar chart — fetched once per user.
  useEffect(() => {
    if (!user) return;
    setLoading(true);
    Promise.all(lastNDates(7).map((d) => fetchAnalytics(user.uid, d))).then((data) => {
      setWeek(data);
      setLoading(false);
    });
  }, [user]);

  // Stat cards follow whichever date is picked, independent of the chart range.
  useEffect(() => {
    if (!user) return;
    fetchAnalytics(user.uid, selectedDate).then(setSelected);
  }, [user, selectedDate]);

  if (!user) {
    return (
      <section className="space-y-4">
        <p>Please log in to view your nutrition analytics.</p>
      </section>
    );
  }

  const tier = selected?.tier ?? "free";
  const limit = getMealLimit(tier);
  const remaining =
    limit === Infinity ? null : Math.max(limit - (selected?.mealCount ?? 0), 0);
  const maxCalories = Math.max(...week.map((d) => d.totalCalories), 1);

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold mb-2">Nutrition Analytics</h1>
        <p className="text-black/60 dark:text-white/60">
          Track your daily calorie totals.
        </p>
      </div>

      <Card variant="elevated" className="flex items-center justify-between">
        <p className="text-sm text-black/60 dark:text-white/60">Viewing</p>
        <FormInput
          type="date"
          label="Date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="w-auto"
        />
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          label="Calories"
          value={selected?.totalCalories ?? 0}
          unit={selectedDate}
          variant="highlight"
        />
        <StatCard label="Meals logged" value={selected?.mealCount ?? 0} unit={selectedDate} />
        {remaining !== null && (
          <StatCard label="Meals remaining" value={remaining} unit="free tier quota" />
        )}
      </div>

      <div className="space-y-4">
        <h2 className="font-semibold">Last 7 Days</h2>
        {loading ? (
          <p className="text-black/60 dark:text-white/60">Loading…</p>
        ) : (
          <div className="space-y-2">
            {week.map((d) => (
              <div key={d.date} className="flex items-center justify-between text-sm">
                <span className="text-black/70 dark:text-white/70 w-24">{d.date}</span>
                <div className="flex-1 mx-4 h-6 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-green-500 rounded-full"
                    style={{ width: `${(d.totalCalories / maxCalories) * 100}%` }}
                  />
                </div>
                <span className="font-semibold w-28 text-right">
                  {d.totalCalories} cal · {d.mealCount}m
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
