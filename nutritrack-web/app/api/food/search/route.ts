import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "firebase/database";
import { firebaseApp } from "@/app/lib/firebase";
import { getFoodCacheEntry, saveFoodCacheEntry } from "@/app/lib/queries";
import { FoodItem, normalizeFoodQuery } from "@/app/lib/types";

const db = getDatabase(firebaseApp);

/**
 * USDA FoodData Central API configuration
 * Free tier: ~3500 requests/hour, no key required
 */
const USDA_API_BASE = "https://fdc.nal.usda.gov/api/foods/search";
const USDA_QUERY_PARAMS = {
  pageSize: "25",
  sortBy: "dataType.keyword",
  sortOrder: "asc",
};

interface USDASearchResult {
  foods: USDAFood[];
}

interface USDAFood {
  fdcId: string;
  description: string;
  dataType: string;
  foodNutrients: USDANutrient[];
  brandOwner?: string;
}

interface USDANutrient {
  nutrientId: number;
  nutrientName: string;
  value: number;
  unitName: string;
}

/**
 * Convert USDA food data to our FoodItem format
 */
function convertUSDAToFoodItem(foodData: USDAFood): FoodItem | null {
  try {
    // Extract key nutrients (per 100g if available, otherwise per USDA standard serving)
    const nutrients = foodData.foodNutrients || [];

    const getByNutrient = (name: string): number => {
      const nut = nutrients.find((n) => n.nutrientName.toLowerCase().includes(name.toLowerCase()));
      return nut?.value || 0;
    };

    const protein = getByNutrient("protein");
    const carbs = getByNutrient("carbohydrate");
    const fat = getByNutrient("total lipid");
    const calories = getByNutrient("energy");

    // Only return if we have reasonable macros
    if (calories === 0 || (protein === 0 && carbs === 0 && fat === 0)) {
      return null;
    }

    return {
      id: `usda_${foodData.fdcId}`,
      name: foodData.description.split(",")[0].trim(),
      brand: foodData.brandOwner || undefined,
      servingSize: "100g",
      servingSizeGrams: 100,
      macros: {
        protein: Math.round(protein * 100) / 100,
        carbs: Math.round(carbs * 100) / 100,
        fat: Math.round(fat * 100) / 100,
      },
      micros: {
        sodium: getByNutrient("sodium"),
        fiber: getByNutrient("fiber"),
      },
      source: "usda",
      sourceId: foodData.fdcId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  } catch (error) {
    console.error("Error converting USDA food:", error);
    return null;
  }
}

/**
 * GET /api/food/search?query=chicken+breast
 * Search USDA FoodData Central for a food, with caching
 */
export async function GET(request: NextRequest) {
  try {
    const query = request.nextUrl.searchParams.get("query");
    if (!query || query.length < 2) {
      return NextResponse.json(
        { error: "Query must be at least 2 characters" },
        { status: 400 }
      );
    }

    const normalized = normalizeFoodQuery(query);

    // Check cache first
    const cached = await getFoodCacheEntry(db, normalized);
    if (cached) {
      return NextResponse.json({ results: [cached], fromCache: true }, { status: 200 });
    }

    // Query USDA API
    const params = new URLSearchParams({
      ...USDA_QUERY_PARAMS,
      query: normalized,
    });

    const response = await fetch(`${USDA_API_BASE}?${params}`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `USDA API error: ${response.statusText}` },
        { status: response.status }
      );
    }

    const data = (await response.json()) as USDASearchResult;
    const results: FoodItem[] = [];

    // Convert and cache top results
    for (const food of (data.foods || []).slice(0, 5)) {
      const item = convertUSDAToFoodItem(food);
      if (item) {
        results.push(item);
        // Cache the first result for this query
        if (results.length === 1) {
          await saveFoodCacheEntry(db, normalized, item).catch(console.error);
        }
      }
    }

    if (results.length === 0) {
      return NextResponse.json(
        { error: "No foods found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { results, fromCache: false },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error searching USDA database:", error);
    return NextResponse.json(
      { error: "Failed to search food database" },
      { status: 500 }
    );
  }
}
