/**
 * NutriTrack Database Types
 *
 * TypeScript interfaces for Firebase Realtime Database schema.
 * These types define the shape of all data in the RTDB.
 */

// ============================================================================
// User Types
// ============================================================================

export interface User {
  /** Firebase Auth UID */
  uid?: string;

  /** Email address (unique) */
  email: string;

  /** User's full name */
  displayName: string;

  /** Avatar URL from auth provider */
  photoURL?: string;

  /** Account creation timestamp (ms) */
  createdAt: number;

  /** Last update timestamp (ms) */
  updatedAt: number;
}

// ============================================================================
// Subscription Types
// ============================================================================

export type SubscriptionTier = 'free' | 'premium';
export type SubscriptionStatus = 'active' | 'past_due' | 'canceled';

export interface Subscription {
  /** Subscription tier: free or premium */
  tier: SubscriptionTier;

  /** Subscription status */
  status: SubscriptionStatus;

  /** Stripe customer ID (cus_...) */
  stripeCustomerId: string;

  /** Stripe subscription ID (sub_...) */
  stripeSubscriptionId?: string | null;

  /** Start of current billing period (ms) */
  currentPeriodStart?: number;

  /** End of current billing period (ms) */
  currentPeriodEnd?: number;

  /** When subscription was canceled (ms), or null if active */
  canceledAt?: number | null;

  /** Last update timestamp (ms) */
  updatedAt: number;
}

// ============================================================================
// Meal Types
// ============================================================================

export type MealSource = 'manual' | 'vision';

export interface MacroNutrients {
  /** Protein in grams */
  protein: number;

  /** Carbohydrates in grams */
  carbs: number;

  /** Fat in grams */
  fat: number;
}

export interface Meal {
  /** Unique meal ID */
  id: string;

  /** Meal name/description */
  name: string;

  /** Date meal was eaten (ISO 8601: YYYY-MM-DD) */
  date: string;

  /** Timestamp when meal was eaten (ms) */
  timestamp: number;

  /** Total calories */
  calories: number;

  /** Macro nutrient breakdown */
  macros: MacroNutrients;

  /** Optional user notes */
  notes?: string;

  /** How the meal was logged: manual entry or vision scan */
  source: MealSource;

  /** Creation timestamp (ms) */
  createdAt: number;

  /** Last update timestamp (ms) */
  updatedAt: number;
}

// ============================================================================
// Analytics Types (Denormalized Daily Aggregates)
// ============================================================================

export interface DailyAnalytics {
  /** Date of analytics record (ISO 8601: YYYY-MM-DD) */
  date: string;

  /** Sum of all calories for the day */
  totalCalories: number;

  /** Count of meals logged for the day */
  mealCount: number;

  /** Aggregated macros for the day */
  macros: MacroNutrients;

  /** Last update timestamp (ms) */
  updatedAt: number;
}

// ============================================================================
// Quota Tracking Types
// ============================================================================

export interface DailyQuota {
  /** Count of meals logged for the day */
  mealCount: number;

  /** Whether daily meal limit has been exceeded */
  isLimitExceeded: boolean;

  /** Last update timestamp (ms) */
  updatedAt: number;
}

// ============================================================================
// Firebase RTDB Structure Types
// ============================================================================

/** Complete RTDB structure */
export interface DatabaseSchema {
  users?: Record<string, User>;
  subscriptions?: Record<string, Subscription>;
  meals?: Record<string, Record<string, Record<string, Meal>>>;
  analytics?: Record<string, Record<string, DailyAnalytics>>;
  quotas?: Record<string, Record<string, DailyQuota>>;
}

/** Meals organized by user ID and date */
export interface UserMeals {
  [date: string]: {
    [mealId: string]: Meal;
  };
}

/** Analytics organized by user ID and date */
export interface UserAnalytics {
  [date: string]: DailyAnalytics;
}

/** Quotas organized by user ID and date */
export interface UserQuotas {
  [date: string]: DailyQuota;
}

// ============================================================================
// Exercise Types
// ============================================================================

export interface Exercise {
  /** Unique exercise ID */
  id: string;

  /** Exercise name (e.g. "Bench Press", "Running") */
  name: string;

  /** METs value (metabolic equivalent) for calorie burn estimation */
  mets: number;

  /** Exercise category (e.g. "strength", "cardio", "flexibility") */
  category: 'strength' | 'cardio' | 'flexibility' | 'sports';

  /** Optional description */
  description?: string;

  /** Creation timestamp (ms) */
  createdAt: number;

  /** Last update timestamp (ms) */
  updatedAt: number;
}

export interface LoggedExercise {
  /** Unique log entry ID */
  id: string;

  /** Reference to Exercise ID */
  exerciseId: string;

  /** Date exercise was performed (ISO 8601: YYYY-MM-DD) */
  date: string;

  /** Timestamp when exercise was performed (ms) */
  timestamp: number;

  /** Duration in minutes */
  durationMinutes: number;

  /** Estimated calories burned (computed from METs * weight * duration) */
  caloriesBurned: number;

  /** Optional user notes */
  notes?: string;

  /** Creation timestamp (ms) */
  createdAt: number;

  /** Last update timestamp (ms) */
  updatedAt: number;
}

// ============================================================================
// Weight & Goal Types
// ============================================================================

export interface WeightEntry {
  /** Unique weight entry ID */
  id: string;

  /** Date weight was recorded (ISO 8601: YYYY-MM-DD) */
  date: string;

  /** Timestamp when weight was recorded (ms) */
  timestamp: number;

  /** Weight in pounds */
  weightLbs: number;

  /** Source of entry (manual for now; could expand to device sync later) */
  source: 'manual';

  /** Optional notes */
  notes?: string;

  /** Creation timestamp (ms) */
  createdAt: number;

  /** Last update timestamp (ms) */
  updatedAt: number;
}

export interface UserGoal {
  /** Unique goal ID */
  id: string;

  /** Target weight in pounds */
  targetWeightLbs: number;

  /** Target date (ISO 8601: YYYY-MM-DD) */
  targetDate: string;

  /** Daily calorie target (computed from deficit goal) */
  dailyCalorieTarget: number;

  /** Macro split targets (percentages must sum to ~100) */
  macroTargets: {
    proteinPercent: number;
    carbsPercent: number;
    fatPercent: number;
  };

  /** Computed daily deficit/surplus in calories (negative = deficit, positive = surplus) */
  dailyDeficitCalories: number;

  /** Goal status */
  status: 'active' | 'paused' | 'completed' | 'abandoned';

  /** Creation timestamp (ms) */
  createdAt: number;

  /** Last update timestamp (ms) */
  updatedAt: number;
}

// ============================================================================
// Food & Nutrition Types
// ============================================================================

export interface FoodItem {
  /** Unique food item ID */
  id: string;

  /** Food name (e.g. "Chicken Breast" or "Apple") */
  name: string;

  /** Brand name if applicable */
  brand?: string;

  /** Serving size description (e.g. "100g", "1 cup", "1 medium") */
  servingSize: string;

  /** Serving size in grams (for normalization) */
  servingSizeGrams: number;

  /** Macro nutrients per serving */
  macros: MacroNutrients;

  /** Micronutrients per serving (optional, for premium tier) */
  micros?: {
    sodium?: number;
    sugar?: number;
    fiber?: number;
    iron?: number;
    calcium?: number;
    vitaminD?: number;
    [key: string]: number | undefined;
  };

  /** Source of the food item data */
  source: 'usda' | 'barcode' | 'user';

  /** External source ID (e.g. USDA FDC ID or UPC barcode) */
  sourceId?: string;

  /** Creation timestamp (ms) */
  createdAt: number;

  /** Last update timestamp (ms) */
  updatedAt: number;
}

// ============================================================================
// Fridge & Meal Planning Types
// ============================================================================

export interface FridgeItem {
  /** Unique fridge item ID */
  id: string;

  /** Reference to FoodItem ID */
  foodItemId: string;

  /** Quantity in servings (e.g. "2.5" = 2.5 servings of the food) */
  quantity: number;

  /** Date the item was added to the fridge (ISO 8601: YYYY-MM-DD) */
  dateAdded: string;

  /** Expected expiration date (ISO 8601: YYYY-MM-DD), optional */
  expirationDate?: string;

  /** How the item was added to inventory */
  source: 'manual' | 'barcode' | 'photo';

  /** Last update timestamp (ms) */
  updatedAt: number;
}

// ============================================================================
// Feature Flag Types
// ============================================================================

export interface FeatureAccess {
  /** Can log unlimited meals (premium only) */
  unlimited_meals: boolean;

  /** Maximum meals per day (10 for free, unlimited for premium) */
  max_meals_per_day: number;

  /** Can use vision scan feature (premium only) */
  vision_scan: boolean;

  /** Can view advanced analytics (premium only) */
  advanced_analytics: boolean;
}

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface CreateMealRequest {
  name: string;
  date: string;
  calories: number;
  macros: MacroNutrients;
  notes?: string;
  source: MealSource;
}

export interface UpdateMealRequest {
  name?: string;
  calories?: number;
  macros?: MacroNutrients;
  notes?: string;
}

export interface UpdateSubscriptionRequest {
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  stripeCustomerId: string;
  stripeSubscriptionId?: string;
}

// ============================================================================
// Validation Constants
// ============================================================================

export const MEAL_LIMITS = {
  FREE: 10,
  PREMIUM: Infinity,
} as const;

export const MACRO_DEFAULTS: MacroNutrients = {
  protein: 0,
  carbs: 0,
  fat: 0,
};

export const SUBSCRIPTION_LIMITS: Record<SubscriptionTier, number> = {
  free: MEAL_LIMITS.FREE,
  premium: MEAL_LIMITS.PREMIUM,
};

// ============================================================================
// Type Guards
// ============================================================================

export function isValidSubscriptionTier(tier: unknown): tier is SubscriptionTier {
  return tier === 'free' || tier === 'premium';
}

export function isValidSubscriptionStatus(status: unknown): status is SubscriptionStatus {
  return status === 'active' || status === 'past_due' || status === 'canceled';
}

export function isValidMealSource(source: unknown): source is MealSource {
  return source === 'manual' || source === 'vision';
}

export function isValidMeal(data: unknown): data is Meal {
  if (typeof data !== 'object' || data === null) return false;
  const meal = data as Record<string, unknown>;
  return (
    typeof meal.id === 'string' &&
    typeof meal.name === 'string' &&
    typeof meal.date === 'string' &&
    typeof meal.timestamp === 'number' &&
    typeof meal.calories === 'number' &&
    meal.calories > 0 &&
    typeof meal.macros === 'object' &&
    meal.macros !== null &&
    typeof (meal.macros as Record<string, unknown>).protein === 'number' &&
    typeof (meal.macros as Record<string, unknown>).carbs === 'number' &&
    typeof (meal.macros as Record<string, unknown>).fat === 'number' &&
    isValidMealSource(meal.source) &&
    typeof meal.createdAt === 'number' &&
    typeof meal.updatedAt === 'number'
  );
}

export function isValidUser(data: unknown): data is User {
  if (typeof data !== 'object' || data === null) return false;
  const user = data as Record<string, unknown>;
  return (
    typeof user.email === 'string' &&
    typeof user.displayName === 'string' &&
    typeof user.createdAt === 'number' &&
    typeof user.updatedAt === 'number'
  );
}

export function isValidSubscription(data: unknown): data is Subscription {
  if (typeof data !== 'object' || data === null) return false;
  const sub = data as Record<string, unknown>;
  return (
    isValidSubscriptionTier(sub.tier) &&
    isValidSubscriptionStatus(sub.status) &&
    typeof sub.stripeCustomerId === 'string' &&
    typeof sub.updatedAt === 'number'
  );
}

export function isValidExercise(data: unknown): data is Exercise {
  if (typeof data !== 'object' || data === null) return false;
  const ex = data as Record<string, unknown>;
  return (
    typeof ex.id === 'string' &&
    typeof ex.name === 'string' &&
    typeof ex.mets === 'number' &&
    ex.mets > 0 &&
    ['strength', 'cardio', 'flexibility', 'sports'].includes(ex.category as string) &&
    typeof ex.createdAt === 'number' &&
    typeof ex.updatedAt === 'number'
  );
}

export function isValidLoggedExercise(data: unknown): data is LoggedExercise {
  if (typeof data !== 'object' || data === null) return false;
  const log = data as Record<string, unknown>;
  return (
    typeof log.id === 'string' &&
    typeof log.exerciseId === 'string' &&
    typeof log.date === 'string' &&
    typeof log.timestamp === 'number' &&
    typeof log.durationMinutes === 'number' &&
    log.durationMinutes > 0 &&
    typeof log.caloriesBurned === 'number' &&
    log.caloriesBurned >= 0 &&
    typeof log.createdAt === 'number' &&
    typeof log.updatedAt === 'number'
  );
}

export function isValidWeightEntry(data: unknown): data is WeightEntry {
  if (typeof data !== 'object' || data === null) return false;
  const we = data as Record<string, unknown>;
  return (
    typeof we.id === 'string' &&
    typeof we.date === 'string' &&
    typeof we.timestamp === 'number' &&
    typeof we.weightLbs === 'number' &&
    we.weightLbs > 0 &&
    typeof we.createdAt === 'number' &&
    typeof we.updatedAt === 'number'
  );
}

export function isValidUserGoal(data: unknown): data is UserGoal {
  if (typeof data !== 'object' || data === null) return false;
  const goal = data as Record<string, unknown>;
  const macroTargets = goal.macroTargets as Record<string, unknown> | undefined;
  return (
    typeof goal.id === 'string' &&
    typeof goal.targetWeightLbs === 'number' &&
    goal.targetWeightLbs > 0 &&
    typeof goal.targetDate === 'string' &&
    typeof goal.dailyCalorieTarget === 'number' &&
    goal.dailyCalorieTarget > 0 &&
    typeof goal.dailyDeficitCalories === 'number' &&
    macroTargets !== undefined &&
    typeof macroTargets.proteinPercent === 'number' &&
    typeof macroTargets.carbsPercent === 'number' &&
    typeof macroTargets.fatPercent === 'number' &&
    ['active', 'paused', 'completed', 'abandoned'].includes(goal.status as string) &&
    typeof goal.createdAt === 'number' &&
    typeof goal.updatedAt === 'number'
  );
}

export function isValidFoodItem(data: unknown): data is FoodItem {
  if (typeof data !== 'object' || data === null) return false;
  const food = data as Record<string, unknown>;
  return (
    typeof food.id === 'string' &&
    typeof food.name === 'string' &&
    typeof food.servingSize === 'string' &&
    typeof food.servingSizeGrams === 'number' &&
    food.servingSizeGrams > 0 &&
    typeof food.macros === 'object' &&
    food.macros !== null &&
    typeof (food.macros as Record<string, unknown>).protein === 'number' &&
    typeof (food.macros as Record<string, unknown>).carbs === 'number' &&
    typeof (food.macros as Record<string, unknown>).fat === 'number' &&
    ['usda', 'barcode', 'user'].includes(food.source as string) &&
    typeof food.createdAt === 'number' &&
    typeof food.updatedAt === 'number'
  );
}

export function isValidFridgeItem(data: unknown): data is FridgeItem {
  if (typeof data !== 'object' || data === null) return false;
  const item = data as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.foodItemId === 'string' &&
    typeof item.quantity === 'number' &&
    item.quantity > 0 &&
    typeof item.dateAdded === 'string' &&
    ['manual', 'barcode', 'photo'].includes(item.source as string) &&
    typeof item.updatedAt === 'number'
  );
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Calculate total calories for a day's meals
 */
export function calculateDailyCalories(meals: Record<string, Meal> | null | undefined): number {
  if (!meals) return 0;
  return Object.values(meals).reduce((total, meal) => total + meal.calories, 0);
}

/**
 * Calculate total macros for a day's meals
 */
export function calculateDailyMacros(meals: Record<string, Meal> | null | undefined): MacroNutrients {
  if (!meals) return MACRO_DEFAULTS;
  return Object.values(meals).reduce(
    (totals, meal) => ({
      protein: totals.protein + meal.macros.protein,
      carbs: totals.carbs + meal.macros.carbs,
      fat: totals.fat + meal.macros.fat,
    }),
    MACRO_DEFAULTS,
  );
}

/**
 * Get meal limit for a subscription tier
 */
export function getMealLimit(tier: SubscriptionTier): number {
  return SUBSCRIPTION_LIMITS[tier];
}

/**
 * Check if user can log a new meal based on tier and daily count
 */
export function canLogMeal(tier: SubscriptionTier, currentMealCount: number): boolean {
  const limit = getMealLimit(tier);
  return currentMealCount < limit;
}

/**
 * Format date as ISO string (YYYY-MM-DD)
 */
export function formatDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parse ISO date string to Date object
 */
export function parseDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Get today's date as ISO string
 */
export function getToday(): string {
  return formatDate();
}

/**
 * Check if date string is valid ISO format (YYYY-MM-DD)
 */
export function isValidDateFormat(dateStr: unknown): boolean {
  if (typeof dateStr !== 'string') return false;
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
}

// ============================================================================
// Exercise Helpers
// ============================================================================

/**
 * Estimate calories burned for an exercise session
 * Formula: METs * weight (kg) * duration (hours)
 * Note: assumes average 70kg body weight if not provided
 */
export function estimateCaloriesBurned(mets: number, durationMinutes: number, weightKg: number = 70): number {
  const durationHours = durationMinutes / 60;
  return Math.round(mets * weightKg * durationHours);
}

// ============================================================================
// Weight & Goal Helpers
// ============================================================================

/**
 * Calculate daily calorie deficit needed to reach weight loss goal
 * Formula: (target - current) * 3500 / days (negative for loss, positive for gain)
 *
 * @param currentWeightLbs Current weight in pounds
 * @param targetWeightLbs Target weight in pounds
 * @param targetDate Goal date (ISO 8601: YYYY-MM-DD)
 * @returns Daily calorie deficit (negative for weight loss, positive for gain)
 */
export function calculateDailyDeficit(currentWeightLbs: number, targetWeightLbs: number, targetDate: string): number {
  const poundsToLose = targetWeightLbs - currentWeightLbs; // negative for loss
  const today = new Date();
  const goalDate = new Date(targetDate);
  const daysToGoal = Math.max(1, Math.floor((goalDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));

  const totalCaloriesDiff = poundsToLose * 3500;
  return Math.round(totalCaloriesDiff / daysToGoal);
}

/**
 * Calculate daily calorie target from maintenance and deficit
 * For weight loss (deficit=-500): 2000 + (-500) = 1500 cal/day
 * For weight gain (deficit=+500): 2000 + 500 = 2500 cal/day
 *
 * @param deficitCalories Daily deficit (negative for loss, positive for gain)
 * @returns Recommended daily calorie target
 */
export function calculateDailyCalorieTarget(deficitCalories: number): number {
  const maintenanceEstimate = 2000;
  return maintenanceEstimate + deficitCalories;
}

/**
 * Calculate macro gram targets from daily calorie target and percentages
 * Formula: (calorieTarget * percentage) / 4 for protein/carbs, / 9 for fat
 */
export function calculateMacroGrams(
  dailyCalorieTarget: number,
  proteinPercent: number,
  carbsPercent: number,
  fatPercent: number,
): MacroNutrients {
  return {
    protein: Math.round((dailyCalorieTarget * proteinPercent) / 100 / 4),
    carbs: Math.round((dailyCalorieTarget * carbsPercent) / 100 / 4),
    fat: Math.round((dailyCalorieTarget * fatPercent) / 100 / 9),
  };
}

/**
 * Smooth weight entries using 7-day rolling average
 * Reduces noise from daily water weight fluctuations
 */
export function getWeightTrendSmoothed(entries: WeightEntry[]): Array<{ date: string; smoothedWeight: number }> {
  if (entries.length === 0) return [];

  const sorted = [...entries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return sorted.map((entry, idx) => {
    const windowStart = Math.max(0, idx - 3);
    const windowEnd = Math.min(sorted.length, idx + 4);
    const window = sorted.slice(windowStart, windowEnd);
    const avg = window.reduce((sum, e) => sum + e.weightLbs, 0) / window.length;

    return {
      date: entry.date,
      smoothedWeight: Math.round(avg * 10) / 10,
    };
  });
}

// ============================================================================
// Food & Nutrition Helpers
// ============================================================================

/**
 * Normalize a food search query for cache key (lowercase, trim whitespace)
 */
export function normalizeFoodQuery(query: string): string {
  return query.toLowerCase().trim().replace(/\s+/g, ' ');
}
