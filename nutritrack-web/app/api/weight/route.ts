import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "firebase/database";
import { firebaseApp } from "@/app/lib/firebase";
import { addWeightEntry, getWeightEntriesInRange } from "@/app/lib/queries";
import { isValidWeightEntry, WeightEntry, formatDate } from "@/app/lib/types";

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

const db = getDatabase(firebaseApp);

/**
 * POST /api/weight
 * Create a new weight entry for the authenticated user
 *
 * Body:
 * {
 *   date: "YYYY-MM-DD",
 *   weightLbs: number,
 *   notes?: string
 * }
 */
export async function POST(request: NextRequest) {
  try {
    // TODO: Add auth check to extract uid from Firebase token
    // For now, accept uid from header for testing
    const uid = request.headers.get("x-user-id");
    if (!uid) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { date, weightLbs, notes } = body;

    if (!date || typeof weightLbs !== "number" || weightLbs <= 0) {
      return NextResponse.json(
        { error: "Invalid date or weightLbs" },
        { status: 400 }
      );
    }

    const entry: WeightEntry = {
      id: generateId(),
      date,
      timestamp: Date.now(),
      weightLbs,
      source: "manual",
      notes,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    if (!isValidWeightEntry(entry)) {
      return NextResponse.json(
        { error: "Invalid weight entry" },
        { status: 400 }
      );
    }

    await addWeightEntry(db, uid, entry);

    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    console.error("Error creating weight entry:", error);
    return NextResponse.json(
      { error: "Failed to create weight entry" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/weight?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
 * Fetch weight entries in a date range (default: last 30 days)
 */
export async function GET(request: NextRequest) {
  try {
    // TODO: Add auth check
    const uid = request.headers.get("x-user-id");
    if (!uid) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    let startDate = searchParams.get("startDate");
    let endDate = searchParams.get("endDate");

    // Default to last 30 days if not specified
    if (!startDate || !endDate) {
      const today = new Date();
      endDate = formatDate(today);
      const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
      startDate = formatDate(thirtyDaysAgo);
    }

    const entries = await getWeightEntriesInRange(db, uid, startDate!, endDate!);

    return NextResponse.json(entries, { status: 200 });
  } catch (error) {
    console.error("Error fetching weight entries:", error);
    return NextResponse.json(
      { error: "Failed to fetch weight entries" },
      { status: 500 }
    );
  }
}
