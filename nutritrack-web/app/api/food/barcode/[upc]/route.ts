import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "firebase/database";
import { firebaseApp } from "@/app/lib/firebase";
import { getFoodCacheEntry, saveFoodCacheEntry } from "@/app/lib/queries";
import { FoodItem } from "@/app/lib/types";

const db = getDatabase(firebaseApp);

/**
 * Open Food Facts API (free, crowdsourced food database)
 * Excellent for barcode scanning, ~7M items
 */
const OFF_API_BASE = "https://world.openfoodfacts.org/api/v0/product";

interface OFFProduct {
  code: string;
  product_name: string;
  brands?: string;
  nutriments?: Record<string, number>;
  nutriment_energy_unit?: string;
}

/**
 * Convert Open Food Facts product data to our FoodItem format
 */
function convertOFFToFoodItem(product: OFFProduct): FoodItem | null {
  try {
    const nutri = product.nutriments || {};

    // Open Food Facts stores energy in kJ, convert to calories
    const energyKj = nutri.energy || 0;
    const calories = Math.round((energyKj / 4.184) * 100) / 100;

    // Get macros (per 100g)
    const protein = (nutri.proteins || 0) as number;
    const carbs = (nutri.carbohydrates || 0) as number;
    const fat = (nutri.fat || 0) as number;

    // Skip if no nutrition data
    if (calories === 0 && protein === 0 && carbs === 0 && fat === 0) {
      return null;
    }

    return {
      id: `off_${product.code}`,
      name: product.product_name,
      brand: product.brands || undefined,
      servingSize: "100g",
      servingSizeGrams: 100,
      macros: {
        protein: Math.round(protein * 100) / 100,
        carbs: Math.round(carbs * 100) / 100,
        fat: Math.round(fat * 100) / 100,
      },
      micros: {
        sodium: (nutri.sodium || 0) as number,
        fiber: (nutri.fiber || 0) as number,
        sugar: (nutri.sugars || 0) as number,
      },
      source: "barcode",
      sourceId: product.code,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  } catch (error) {
    console.error("Error converting OFF product:", error);
    return null;
  }
}

/**
 * GET /api/food/barcode/[upc]
 * Look up a food by UPC barcode using Open Food Facts, with caching
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { upc: string } }
) {
  try {
    const { upc } = params;

    if (!upc || upc.length < 8) {
      return NextResponse.json(
        { error: "Invalid UPC code" },
        { status: 400 }
      );
    }

    // Check cache first (use UPC as cache key)
    const cached = await getFoodCacheEntry(db, upc);
    if (cached) {
      return NextResponse.json(
        { result: cached, fromCache: true },
        { status: 200 }
      );
    }

    // Query Open Food Facts API
    const response = await fetch(
      `${OFF_API_BASE}/${upc}.json`,
      { method: "GET", headers: { Accept: "application/json" } }
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "Barcode not found" },
        { status: 404 }
      );
    }

    const data = (await response.json()) as { product?: OFFProduct };
    if (!data.product) {
      return NextResponse.json(
        { error: "No product data" },
        { status: 404 }
      );
    }

    const item = convertOFFToFoodItem(data.product);
    if (!item) {
      return NextResponse.json(
        { error: "Insufficient nutrition data" },
        { status: 400 }
      );
    }

    // Cache the result
    await saveFoodCacheEntry(db, upc, item).catch(console.error);

    return NextResponse.json(
      { result: item, fromCache: false },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error looking up barcode:", error);
    return NextResponse.json(
      { error: "Failed to lookup barcode" },
      { status: 500 }
    );
  }
}
