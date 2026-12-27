import { NextResponse } from "next/server";
import exercises from "@/app/data/exercises.json";

/**
 * GET /api/exercises
 * Returns the static exercise database (METs values for calorie calculation)
 * No auth required; this is reference data used by all users
 */
export async function GET() {
  try {
    return NextResponse.json(exercises, { status: 200 });
  } catch (error) {
    console.error("Error serving exercises:", error);
    return NextResponse.json({ error: "Failed to fetch exercises" }, { status: 500 });
  }
}
