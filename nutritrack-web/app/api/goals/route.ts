import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "firebase/database";
import { firebaseApp } from "@/app/lib/firebase";
import { getUserGoal, saveUserGoal } from "@/app/lib/queries";
import {
  isValidUserGoal,
  UserGoal,
  calculateDailyDeficit,
  calculateDailyCalorieTarget,
  calculateMacroGrams,
} from "@/app/lib/types";

const db = getDatabase(firebaseApp);

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * POST /api/goals
 * Create or update a user's fitness goal
 *
 * Body:
 * {
 *   currentWeightLbs: number,
 *   targetWeightLbs: number,
 *   targetDate: "YYYY-MM-DD",
 *   macroTargets?: { proteinPercent, carbsPercent, fatPercent }
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const uid = request.headers.get("x-user-id");
    if (!uid) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      currentWeightLbs,
      targetWeightLbs,
      targetDate,
      macroTargets = { proteinPercent: 30, carbsPercent: 45, fatPercent: 25 },
    } = body;

    if (
      !currentWeightLbs ||
      !targetWeightLbs ||
      !targetDate ||
      currentWeightLbs <= 0 ||
      targetWeightLbs <= 0
    ) {
      return NextResponse.json(
        { error: "Invalid weight or target date" },
        { status: 400 }
      );
    }

    // Calculate daily deficit needed
    const dailyDeficitCalories = calculateDailyDeficit(
      currentWeightLbs,
      targetWeightLbs,
      targetDate
    );

    // Calculate daily calorie target
    const dailyCalorieTarget = calculateDailyCalorieTarget(dailyDeficitCalories);

    // Calculate macro targets in grams
    const computedMacros = calculateMacroGrams(
      dailyCalorieTarget,
      macroTargets.proteinPercent,
      macroTargets.carbsPercent,
      macroTargets.fatPercent
    );

    const goal: UserGoal = {
      id: generateId(),
      targetWeightLbs,
      targetDate,
      dailyCalorieTarget,
      macroTargets,
      dailyDeficitCalories,
      status: "active",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    if (!isValidUserGoal(goal)) {
      return NextResponse.json({ error: "Invalid goal" }, { status: 400 });
    }

    await saveUserGoal(db, uid, goal);

    return NextResponse.json(
      {
        ...goal,
        computedMacros,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating goal:", error);
    return NextResponse.json(
      { error: "Failed to create goal" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/goals
 * Fetch user's active goal
 */
export async function GET(request: NextRequest) {
  try {
    const uid = request.headers.get("x-user-id");
    if (!uid) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const goal = await getUserGoal(db, uid);

    if (!goal) {
      return NextResponse.json(
        { error: "No active goal" },
        { status: 404 }
      );
    }

    // Recompute macro grams for client consumption
    const computedMacros = calculateMacroGrams(
      goal.dailyCalorieTarget,
      goal.macroTargets.proteinPercent,
      goal.macroTargets.carbsPercent,
      goal.macroTargets.fatPercent
    );

    return NextResponse.json(
      {
        ...goal,
        computedMacros,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching goal:", error);
    return NextResponse.json(
      { error: "Failed to fetch goal" },
      { status: 500 }
    );
  }
}
