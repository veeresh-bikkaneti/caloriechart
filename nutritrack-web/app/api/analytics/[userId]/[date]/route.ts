import { NextResponse } from "next/server";
import { rtdb } from "@/app/lib/firebase";
import {
  getDailyAnalytics,
  getMealsForDate,
  calculateAnalyticsFromMeals,
  getSubscriptionStatus,
} from "@/app/lib/queries";

// No Cloud Function populates /analytics/{uid}/{date} in this MVP, so we
// aggregate from /meals/{uid}/{date} whenever the denormalized record is
// missing (see ../server's queries.ts calculateAnalyticsFromMeals docstring).
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ userId: string; date: string }> },
) {
  const { userId, date } = await params;

  const [analytics, subscription] = await Promise.all([
    getDailyAnalytics(rtdb, userId, date),
    getSubscriptionStatus(rtdb, userId),
  ]);

  const tier = subscription?.tier ?? "free";

  if (analytics) {
    return NextResponse.json({
      date,
      totalCalories: analytics.totalCalories,
      mealCount: analytics.mealCount,
      tier,
    });
  }

  const meals = await getMealsForDate(rtdb, userId, date);
  const fallback = calculateAnalyticsFromMeals(date, meals);
  return NextResponse.json({
    date,
    totalCalories: fallback.totalCalories,
    mealCount: fallback.mealCount,
    tier,
  });
}
