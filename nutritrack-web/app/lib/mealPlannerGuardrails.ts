import { MacroNutrients, UserGoal, FridgeItem, calculateDailyMacros } from "./types";

/**
 * User's long-term memory for meal planning (loaded from RTDB)
 */
export interface UserLongTermMemory {
  goal: UserGoal;
  allergies: string[];
  dietaryRestrictions: string[];
  fridgeInventory: Record<string, FridgeItem>;
  budgetPerMeal: number; // USD
}

/**
 * Candidate meal/recipe from Spoonacular
 */
export interface MealCandidate {
  id: string;
  title: string;
  servings: number;
  calories: number;
  macros: MacroNutrients;
  ingredients: string[]; // ingredient names for allergy/fridge matching
  missingIngredients?: string[]; // from Spoonacular
  estimatedCostUSD?: number;
}

/**
 * Guardrail validation result
 */
export interface ValidationResult {
  approved: boolean;
  flags: GuardrailFlag[];
  requiresConfirmation: boolean;
  message?: string;
}

export interface GuardrailFlag {
  severity: "info" | "warning" | "block";
  check: string;
  message: string;
}

/**
 * Validate a meal candidate against 5 deterministic checks.
 * LLM proposes, CODE disposes. No guardrail delegated to prompt.
 *
 * Checks run in order; any block = hard reject.
 */
export function validateMealSuggestion(
  candidate: MealCandidate,
  memory: UserLongTermMemory
): ValidationResult {
  const flags: GuardrailFlag[] = [];

  // 1. ALLERGY/RESTRICTION CHECK — hard block
  const allergyHit = checkAllergies(candidate, memory);
  if (allergyHit) {
    flags.push({
      severity: "block",
      check: "allergies",
      message: `Contains allergen: ${allergyHit}`,
    });
    return { approved: false, flags, requiresConfirmation: false };
  }

  // 2. MACRO GUARDRAIL — flag if overage
  const macroFlag = checkMacroOverage(candidate, memory);
  if (macroFlag) {
    flags.push(macroFlag);
  }

  // 3. SHOPPING/BUDGET CHECK — flag if new items or over budget
  const shoppingFlag = checkShoppingAndBudget(candidate, memory);
  if (shoppingFlag) {
    flags.push(shoppingFlag);
  }

  // 4. FITNESS TIMELINE CHECK — hard block if breaches deficit/surplus goal
  const timelineBlock = checkFitnessTimeline(candidate, memory);
  if (timelineBlock) {
    flags.push(timelineBlock);
    return { approved: false, flags, requiresConfirmation: false };
  }

  // 5. Any flag raised = requires user confirmation
  const requiresConfirmation = flags.length > 0;

  return {
    approved: !requiresConfirmation,
    flags,
    requiresConfirmation,
    message: requiresConfirmation
      ? `${flags.length} guardrail(s) flagged. Requires confirmation.`
      : "Approved.",
  };
}

/**
 * Check 1: Allergy/dietary restriction set-intersection
 * Returns allergen name if hit, null otherwise
 */
function checkAllergies(candidate: MealCandidate, memory: UserLongTermMemory): string | null {
  const allergens = [...memory.allergies, ...memory.dietaryRestrictions].map((a) =>
    a.toLowerCase()
  );
  const ingredients = candidate.ingredients.map((i) => i.toLowerCase());

  for (const ingredient of ingredients) {
    for (const allergen of allergens) {
      if (ingredient.includes(allergen) || allergen.includes(ingredient)) {
        return allergen;
      }
    }
  }
  return null;
}

/**
 * Check 2: Macro guardrail
 * Flag if meal would push daily totals >10% over target
 */
function checkMacroOverage(
  candidate: MealCandidate,
  memory: UserLongTermMemory
): GuardrailFlag | null {
  const target = memory.goal.dailyCalorieTarget;
  const tolerance = target * 0.1; // 10% buffer

  if (candidate.calories > target + tolerance) {
    return {
      severity: "warning",
      check: "macros",
      message: `Meal has ${candidate.calories} cal vs. daily target ${target} (+${Math.round(candidate.calories - target)} over)`,
    };
  }
  return null;
}

/**
 * Check 3: Shopping and budget
 * Flag if new items needed or cost exceeds budget
 */
function checkShoppingAndBudget(
  candidate: MealCandidate,
  memory: UserLongTermMemory
): GuardrailFlag | null {
  const missing = candidate.missingIngredients || [];

  // ponytail: flat $1.5/item estimate; refine when cost data available
  const estimatedNewCost = missing.length * 1.5;
  const totalCost = (candidate.estimatedCostUSD || 0) + estimatedNewCost;

  if (missing.length > 2) {
    return {
      severity: "warning",
      check: "shopping",
      message: `Requires ${missing.length} new items (${missing.join(", ")})`,
    };
  }

  if (totalCost > memory.budgetPerMeal) {
    return {
      severity: "warning",
      check: "budget",
      message: `Total cost $${totalCost.toFixed(2)} exceeds budget $${memory.budgetPerMeal.toFixed(2)}`,
    };
  }

  return null;
}

/**
 * Check 4: Fitness timeline breach
 * Block single meal if it contradicts daily goal direction
 * For weight loss (deficit < 0): block if meal > maintenance (~2000 cal)
 * For weight gain (deficit > 0): allow (user needs calorie surplus)
 */
function checkFitnessTimeline(
  candidate: MealCandidate,
  memory: UserLongTermMemory
): GuardrailFlag | null {
  const dailyDeficit = memory.goal.dailyDeficitCalories;
  const mealCals = candidate.calories;
  const maintenanceEstimate = 2000;

  // For weight-loss goals, a single meal shouldn't be a full day of calories
  if (dailyDeficit < 0 && mealCals > maintenanceEstimate) {
    return {
      severity: "block",
      check: "timeline",
      message: `Meal ${mealCals} cal exceeds maintenance (daily deficit goal: ${dailyDeficit} cal)`,
    };
  }

  return null;
}

/**
 * Helper: Estimate remaining macro budget for the day
 * (assumes user has already logged some meals; total budget - logged = remaining)
 */
export function estimateRemainingMacroBudget(
  dailyTarget: MacroNutrients,
  alreadyLogged: MacroNutrients
): MacroNutrients {
  return {
    protein: Math.max(0, dailyTarget.protein - alreadyLogged.protein),
    carbs: Math.max(0, dailyTarget.carbs - alreadyLogged.carbs),
    fat: Math.max(0, dailyTarget.fat - alreadyLogged.fat),
  };
}
