import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "firebase/database";
import { firebaseApp } from "@/app/lib/firebase";
import {
  getUserGoal,
  getFridgeInventory,
  getUserPreferences,
  logMealPlannerSuggestion,
} from "@/app/lib/queries";
import {
  validateMealSuggestion,
  MealCandidate,
  UserLongTermMemory,
} from "@/app/lib/mealPlannerGuardrails";

const db = getDatabase(firebaseApp);
const SPOONACULAR_API_KEY = process.env.SPOONACULAR_API_KEY || "demo"; // TODO: add real key
const SPOONACULAR_BASE = "https://api.spoonacular.com/recipes";

interface SpoonacularRecipe {
  id: number;
  title: string;
  servings: number;
  nutrition: {
    calories: number;
    protein: { value: number };
    carbohydrates: { value: number };
    fat: { value: number };
  };
  extendedIngredients?: Array<{ original: string; name: string }>;
  missedIngredients?: Array<{ original: string; name: string }>;
  usedIngredients?: Array<{ original: string; name: string }>;
  estimatedCost?: { value: number };
}

interface SpoonacularResponse {
  results?: SpoonacularRecipe[];
}

/**
 * POST /api/mealplan/suggest
 * Suggest meal plans based on fridge inventory + user goal
 *
 * Body:
 * {
 *   numSuggestions?: 5
 * }
 *
 * Uses Spoonacular API to find recipes by available ingredients,
 * then runs guardrail validation (LLM proposes, code disposes).
 */
export async function POST(request: NextRequest) {
  try {
    const uid = request.headers.get("x-user-id");
    if (!uid) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { numSuggestions = 5 } = body;

    // Load user's long-term memory
    const [goal, fridge, prefs] = await Promise.all([
      getUserGoal(db, uid),
      getFridgeInventory(db, uid),
      getUserPreferences(db, uid),
    ]);

    if (!goal || !prefs) {
      return NextResponse.json(
        { error: "User must set goals and preferences first" },
        { status: 400 }
      );
    }

    if (!fridge || Object.keys(fridge).length === 0) {
      return NextResponse.json(
        { error: "Fridge inventory empty. Add items first." },
        { status: 400 }
      );
    }

    // Extract ingredient names from fridge
    const fridgeIngredients = Object.values(fridge)
      .map((item) => item.foodItemId) // TODO: resolve to food name
      .filter(Boolean);

    if (fridgeIngredients.length === 0) {
      return NextResponse.json(
        { error: "No foods in fridge inventory" },
        { status: 400 }
      );
    }

    // Query Spoonacular: find recipes using available ingredients
    const params = new URLSearchParams({
      ingredients: fridgeIngredients.slice(0, 5).join(","), // API limits to ~5 ingredients
      number: String(Math.min(numSuggestions, 10)),
      addRecipeInformation: "true",
      fillIngredients: "true",
      apiKey: SPOONACULAR_API_KEY,
    });

    const response = await fetch(`${SPOONACULAR_BASE}/findByIngredients?${params}`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Spoonacular API error: ${response.statusText}` },
        { status: response.status }
      );
    }

    const data = (await response.json()) as SpoonacularResponse;
    const recipes = data.results || [];

    if (recipes.length === 0) {
      return NextResponse.json(
        { suggestions: [], message: "No recipes found for available ingredients" },
        { status: 200 }
      );
    }

    // Build user memory for guardrail validation
    const memory: UserLongTermMemory = {
      goal,
      allergies: prefs.allergies || [],
      dietaryRestrictions: prefs.dietaryRestrictions || [],
      fridgeInventory: fridge,
      budgetPerMeal: prefs.budgetPerMeal,
    };

    // Convert Spoonacular recipes to candidates + validate
    const suggestions: Array<{
      recipe: MealCandidate;
      validation: ReturnType<typeof validateMealSuggestion>;
    }> = [];

    for (const recipe of recipes) {
      const candidate: MealCandidate = {
        id: String(recipe.id),
        title: recipe.title,
        servings: recipe.servings || 1,
        calories: Math.round((recipe.nutrition?.calories || 0) / (recipe.servings || 1)),
        macros: {
          protein: Math.round((recipe.nutrition?.protein?.value || 0) / (recipe.servings || 1)),
          carbs: Math.round(
            (recipe.nutrition?.carbohydrates?.value || 0) / (recipe.servings || 1)
          ),
          fat: Math.round((recipe.nutrition?.fat?.value || 0) / (recipe.servings || 1)),
        },
        ingredients: recipe.extendedIngredients?.map((i) => i.name) || [],
        missingIngredients: recipe.missedIngredients?.map((i) => i.name) || [],
        estimatedCostUSD: recipe.estimatedCost?.value,
      };

      const validation = validateMealSuggestion(candidate, memory);
      suggestions.push({ recipe: candidate, validation });

      // Log the suggestion (episodic memory for agent learning)
      await logMealPlannerSuggestion(db, uid, {
        timestamp: Date.now(),
        mealId: candidate.id,
        suggestion: candidate.title,
        userFeedback: "suggested",
        guardrailFlags: validation.flags.map((f) => f.check),
      }).catch(console.error);
    }

    // ponytail: return all (approved + flagged), never silently reject
    return NextResponse.json(
      {
        suggestions: suggestions.map(({ recipe, validation }) => ({
          recipe,
          validation,
        })),
        totalCount: suggestions.length,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error suggesting meals:", error);
    return NextResponse.json(
      { error: "Failed to suggest meals" },
      { status: 500 }
    );
  }
}
