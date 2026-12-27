/**
 * NutriTrack Firebase RTDB Query Patterns
 *
 * Optimized query helpers for common operations on Firebase Realtime Database.
 * Each function demonstrates best practices for RTDB:
 * - Use direct key lookups when possible (O(1))
 * - Use date-range queries on sorted keys (O(log n) + O(k) results)
 * - Leverage denormalized data (analytics) for expensive reads
 */

import { Database, ref, get, query, orderByChild, startAt, endAt, update, set, child } from 'firebase/database';
import {
  Meal,
  Subscription,
  User,
  DailyAnalytics,
  DailyQuota,
  Exercise,
  LoggedExercise,
  WeightEntry,
  UserGoal,
  FoodItem,
  FridgeItem,
  formatDate,
  calculateDailyCalories,
  calculateDailyMacros,
  getMealLimit,
  MacroNutrients,
  SubscriptionTier,
  normalizeFoodQuery,
} from './types';

// ============================================================================
// USER QUERIES
// ============================================================================

/**
 * Get user profile by UID
 *
 * Query: /users/$uid
 * Performance: O(1) - Direct key lookup
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @returns User profile or null if not found
 */
export async function getUserProfile(db: Database, uid: string): Promise<User | null> {
  try {
    const snapshot = await get(ref(db, `users/${uid}`));
    return snapshot.exists() ? (snapshot.val() as User) : null;
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return null;
  }
}

/**
 * Create or update user profile
 *
 * Mutation: /users/$uid
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param user User data to save
 */
export async function saveUserProfile(db: Database, uid: string, user: Partial<User>): Promise<void> {
  const timestamp = Date.now();
  const userData = {
    ...user,
    updatedAt: timestamp,
  };
  await set(ref(db, `users/${uid}`), userData);
}

// ============================================================================
// SUBSCRIPTION QUERIES
// ============================================================================

/**
 * Get subscription status for user
 *
 * Query: /subscriptions/$uid
 * Performance: O(1) - Direct key lookup
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @returns Subscription or null if not found
 */
export async function getSubscriptionStatus(db: Database, uid: string): Promise<Subscription | null> {
  try {
    const snapshot = await get(ref(db, `subscriptions/${uid}`));
    return snapshot.exists() ? (snapshot.val() as Subscription) : null;
  } catch (error) {
    console.error('Error fetching subscription:', error);
    return null;
  }
}

/**
 * Check if user has active premium subscription
 *
 * Performance: O(1) - Direct key lookup
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @returns true if subscription is active and premium
 */
export async function isPremiumUser(db: Database, uid: string): Promise<boolean> {
  const subscription = await getSubscriptionStatus(db, uid);
  return subscription?.tier === 'premium' && subscription?.status === 'active';
}

/**
 * Update subscription status
 *
 * Mutation: /subscriptions/$uid
 *
 * Typically called from Stripe webhook handler.
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param subscription Partial subscription data to update
 */
export async function updateSubscription(
  db: Database,
  uid: string,
  subscription: Partial<Subscription>,
): Promise<void> {
  const timestamp = Date.now();
  await update(ref(db, `subscriptions/${uid}`), {
    ...subscription,
    updatedAt: timestamp,
  });
}

// ============================================================================
// MEAL QUERIES
// ============================================================================

/**
 * Get all meals for a specific date
 *
 * Query: /meals/$uid/$date
 * Performance: O(1) - Direct key lookup
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param date ISO date string (YYYY-MM-DD)
 * @returns Record of meals for that date, or null if none
 */
export async function getMealsForDate(db: Database, uid: string, date: string): Promise<Record<string, Meal> | null> {
  try {
    const snapshot = await get(ref(db, `meals/${uid}/${date}`));
    return snapshot.exists() ? (snapshot.val() as Record<string, Meal>) : null;
  } catch (error) {
    console.error(`Error fetching meals for ${date}:`, error);
    return null;
  }
}

/**
 * Get meals in a date range
 *
 * Query: /meals/$uid with startAt/endAt on date keys
 * Performance: O(log n) lookup + O(k) for k days of results
 * Firebase Index Required: .indexOn: ["date"]
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param startDate ISO date string (YYYY-MM-DD)
 * @param endDate ISO date string (YYYY-MM-DD)
 * @returns Record of all meals in date range, organized by date
 *
 * @example
 * ```ts
 * const meals = await getMealsInDateRange(db, uid, '2026-07-01', '2026-07-31');
 * // Returns: {
 * //   '2026-07-01': { meal_1: {...}, meal_2: {...} },
 * //   '2026-07-02': { meal_3: {...} },
 * //   ...
 * // }
 * ```
 */
export async function getMealsInDateRange(
  db: Database,
  uid: string,
  startDate: string,
  endDate: string,
): Promise<Record<string, Record<string, Meal>>> {
  try {
    const mealsRef = ref(db, `meals/${uid}`);
    const mealsQuery = query(mealsRef, orderByChild('date'), startAt(startDate), endAt(endDate));
    const snapshot = await get(mealsQuery);

    if (!snapshot.exists()) {
      return {};
    }

    // Snapshot.val() returns meals organized by date
    return snapshot.val() as Record<string, Record<string, Meal>>;
  } catch (error) {
    console.error(`Error fetching meals for range ${startDate} to ${endDate}:`, error);
    return {};
  }
}

/**
 * Get recent meals (last N days)
 *
 * Performance: O(log n) lookup + O(k) for k days
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param days Number of days to look back (default: 7)
 * @returns Record of recent meals organized by date
 */
export async function getRecentMeals(
  db: Database,
  uid: string,
  days: number = 7,
): Promise<Record<string, Record<string, Meal>>> {
  const today = new Date();
  const startDate = new Date(today.getTime() - days * 24 * 60 * 60 * 1000);

  const startDateStr = formatDate(startDate);
  const endDateStr = formatDate(today);

  return getMealsInDateRange(db, uid, startDateStr, endDateStr);
}

/**
 * Get a specific meal
 *
 * Query: /meals/$uid/$date/$mealId
 * Performance: O(1) - Direct key lookup
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param date ISO date string (YYYY-MM-DD)
 * @param mealId Meal ID
 * @returns Meal or null if not found
 */
export async function getMeal(db: Database, uid: string, date: string, mealId: string): Promise<Meal | null> {
  try {
    const snapshot = await get(ref(db, `meals/${uid}/${date}/${mealId}`));
    return snapshot.exists() ? (snapshot.val() as Meal) : null;
  } catch (error) {
    console.error(`Error fetching meal ${mealId}:`, error);
    return null;
  }
}

/**
 * Add a new meal
 *
 * Mutation: /meals/$uid/$date/$mealId
 *
 * Note: This creates the meal record. A Cloud Function should update analytics.
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param meal Meal data to save
 */
export async function addMeal(db: Database, uid: string, meal: Meal): Promise<void> {
  const timestamp = Date.now();
  const mealData = {
    ...meal,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await set(ref(db, `meals/${uid}/${meal.date}/${meal.id}`), mealData);
}

/**
 * Update an existing meal
 *
 * Mutation: /meals/$uid/$date/$mealId
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param date ISO date string (YYYY-MM-DD)
 * @param mealId Meal ID
 * @param updates Partial meal data to update
 */
export async function updateMeal(
  db: Database,
  uid: string,
  date: string,
  mealId: string,
  updates: Partial<Meal>,
): Promise<void> {
  const timestamp = Date.now();
  await update(ref(db, `meals/${uid}/${date}/${mealId}`), {
    ...updates,
    updatedAt: timestamp,
  });
}

/**
 * Delete a meal
 *
 * Mutation: /meals/$uid/$date/$mealId
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param date ISO date string (YYYY-MM-DD)
 * @param mealId Meal ID
 */
export async function deleteMeal(db: Database, uid: string, date: string, mealId: string): Promise<void> {
  await set(ref(db, `meals/${uid}/${date}/${mealId}`), null);
}

// ============================================================================
// QUOTA QUERIES
// ============================================================================

/**
 * Count meals logged for a specific date
 *
 * Query: /meals/$uid/$date
 * Performance: O(1) - Direct key lookup, count children
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param date ISO date string (YYYY-MM-DD)
 * @returns Number of meals logged for that date
 */
export async function getMealCountForDate(db: Database, uid: string, date: string): Promise<number> {
  const meals = await getMealsForDate(db, uid, date);
  return meals ? Object.keys(meals).length : 0;
}

/**
 * Check if user can log a new meal (quota enforcement)
 *
 * Performance: O(1) - Direct key lookup + count
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param subscription User's subscription tier
 * @param date ISO date string (YYYY-MM-DD)
 * @returns true if user can log another meal
 *
 * @example
 * ```ts
 * const canLog = await checkMealQuota(db, uid, subscription, formatDate());
 * if (!canLog) {
 *   throw new Error('Daily meal limit reached');
 * }
 * ```
 */
export async function checkMealQuota(
  db: Database,
  uid: string,
  tier: SubscriptionTier,
  date: string,
): Promise<boolean> {
  const mealCount = await getMealCountForDate(db, uid, date);
  const limit = getMealLimit(tier);
  return mealCount < limit;
}

/**
 * Get or update daily quota tracking
 *
 * Query: /quotas/$uid/$date
 * Performance: O(1) - Direct key lookup
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param date ISO date string (YYYY-MM-DD)
 * @returns DailyQuota or null if not tracked
 */
export async function getDailyQuota(db: Database, uid: string, date: string): Promise<DailyQuota | null> {
  try {
    const snapshot = await get(ref(db, `quotas/${uid}/${date}`));
    return snapshot.exists() ? (snapshot.val() as DailyQuota) : null;
  } catch (error) {
    console.error(`Error fetching quota for ${date}:`, error);
    return null;
  }
}

/**
 * Update daily quota (typically called by Cloud Function on meal add/delete)
 *
 * Mutation: /quotas/$uid/$date
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param date ISO date string (YYYY-MM-DD)
 * @param mealCount Current meal count for the day
 */
export async function updateDailyQuota(
  db: Database,
  uid: string,
  date: string,
  mealCount: number,
  limit: number,
): Promise<void> {
  const timestamp = Date.now();
  await set(ref(db, `quotas/${uid}/${date}`), {
    mealCount,
    isLimitExceeded: mealCount >= limit,
    updatedAt: timestamp,
  });
}

// ============================================================================
// ANALYTICS QUERIES
// ============================================================================

/**
 * Get pre-aggregated daily analytics
 *
 * Query: /analytics/$uid/$date
 * Performance: O(1) - Direct key lookup
 *
 * Benefits: Instant dashboard load, no aggregation needed.
 * Maintained by Cloud Function that sums meals for the day.
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param date ISO date string (YYYY-MM-DD)
 * @returns DailyAnalytics or null if not found
 *
 * @example
 * ```ts
 * const analytics = await getDailyAnalytics(db, uid, '2026-07-20');
 * console.log(`Today: ${analytics.totalCalories} cal, ${analytics.mealCount} meals`);
 * ```
 */
export async function getDailyAnalytics(db: Database, uid: string, date: string): Promise<DailyAnalytics | null> {
  try {
    const snapshot = await get(ref(db, `analytics/${uid}/${date}`));
    return snapshot.exists() ? (snapshot.val() as DailyAnalytics) : null;
  } catch (error) {
    console.error(`Error fetching analytics for ${date}:`, error);
    return null;
  }
}

/**
 * Get analytics for a date range
 *
 * Performance: O(log n) lookup + O(k) for k days
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param startDate ISO date string (YYYY-MM-DD)
 * @param endDate ISO date string (YYYY-MM-DD)
 * @returns Record of analytics by date
 *
 * @example
 * ```ts
 * const weekAnalytics = await getAnalyticsRange(db, uid, '2026-07-14', '2026-07-20');
 * const avgCalories = Object.values(weekAnalytics).reduce((sum, a) => sum + a.totalCalories, 0) / 7;
 * ```
 */
export async function getAnalyticsRange(
  db: Database,
  uid: string,
  startDate: string,
  endDate: string,
): Promise<Record<string, DailyAnalytics>> {
  try {
    const analyticsRef = ref(db, `analytics/${uid}`);
    const analyticsQuery = query(analyticsRef, orderByChild('date'), startAt(startDate), endAt(endDate));
    const snapshot = await get(analyticsQuery);

    if (!snapshot.exists()) {
      return {};
    }

    return snapshot.val() as Record<string, DailyAnalytics>;
  } catch (error) {
    console.error(`Error fetching analytics for range ${startDate} to ${endDate}:`, error);
    return {};
  }
}

/**
 * Calculate analytics from raw meals (fallback if denormalized data missing)
 *
 * Performance: O(n) for n meals - should only use for backfill or testing
 * Production: Use getDailyAnalytics() instead
 *
 * @param meals Record of meals for a day
 * @returns Calculated DailyAnalytics
 */
export function calculateAnalyticsFromMeals(
  date: string,
  meals: Record<string, Meal> | null | undefined,
): DailyAnalytics {
  const mealArray = meals ? Object.values(meals) : [];
  return {
    date,
    totalCalories: calculateDailyCalories(meals),
    mealCount: mealArray.length,
    macros: calculateDailyMacros(meals),
    updatedAt: Date.now(),
  };
}

/**
 * Update daily analytics (typically called by Cloud Function)
 *
 * Mutation: /analytics/$uid/$date
 *
 * Called automatically by Cloud Function when a meal is added/updated/deleted.
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param analytics DailyAnalytics to save
 */
export async function saveDailyAnalytics(db: Database, uid: string, analytics: DailyAnalytics): Promise<void> {
  await set(ref(db, `analytics/${uid}/${analytics.date}`), analytics);
}

// ============================================================================
// BATCH OPERATIONS
// ============================================================================

/**
 * Get complete user state (user profile, subscription, recent meals, analytics)
 *
 * Performance: ~4 parallel O(1) lookups
 * Use case: Dashboard initialization, user login
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @returns Complete user state
 *
 * @example
 * ```ts
 * const state = await getUserState(db, uid);
 * console.log(`${state.user.displayName} - ${state.subscription.tier} tier`);
 * console.log(`Today: ${state.todayAnalytics?.totalCalories || 0} cal`);
 * ```
 */
export async function getUserState(db: Database, uid: string) {
  const today = formatDate();
  const [user, subscription, todayAnalytics, todayMeals] = await Promise.all([
    getUserProfile(db, uid),
    getSubscriptionStatus(db, uid),
    getDailyAnalytics(db, uid, today),
    getMealsForDate(db, uid, today),
  ]);

  return {
    user,
    subscription,
    todayAnalytics,
    todayMeals,
  };
}

/**
 * Reset a user's data (for testing or account deletion)
 *
 * Mutation: Multiple paths
 *
 * WARNING: This deletes all user data. Only for testing or explicit user request.
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 */
export async function resetUserData(db: Database, uid: string): Promise<void> {
  const updates: Record<string, null> = {
    [`meals/${uid}`]: null,
    [`analytics/${uid}`]: null,
    [`quotas/${uid}`]: null,
    // Note: subscriptions and users kept for audit trail
  };
  await update(ref(db), updates);
}

// ============================================================================
// EXERCISE QUERIES
// ============================================================================

/**
 * Get exercise by ID
 * Query: /exercises/$exerciseId
 * Performance: O(1) - Direct key lookup
 */
export async function getExercise(db: Database, exerciseId: string): Promise<Exercise | null> {
  try {
    const snapshot = await get(ref(db, `exercises/${exerciseId}`));
    return snapshot.exists() ? (snapshot.val() as Exercise) : null;
  } catch (error) {
    console.error(`Error fetching exercise ${exerciseId}:`, error);
    return null;
  }
}

/**
 * Get all exercises (static database of common exercises)
 * Query: /exercises
 * Performance: O(k) where k is number of exercises (typically ~150-200)
 */
export async function getAllExercises(db: Database): Promise<Record<string, Exercise>> {
  try {
    const snapshot = await get(ref(db, 'exercises'));
    return snapshot.exists() ? (snapshot.val() as Record<string, Exercise>) : {};
  } catch (error) {
    console.error('Error fetching exercises:', error);
    return {};
  }
}

// ============================================================================
// LOGGED EXERCISE QUERIES
// ============================================================================

/**
 * Get all logged exercises for a user on a specific date
 * Query: /loggedExercises/$uid/$date
 * Performance: O(1) - Direct key lookup
 */
export async function getLoggedExercisesForDate(
  db: Database,
  uid: string,
  date: string,
): Promise<Record<string, LoggedExercise> | null> {
  try {
    const snapshot = await get(ref(db, `loggedExercises/${uid}/${date}`));
    return snapshot.exists() ? (snapshot.val() as Record<string, LoggedExercise>) : null;
  } catch (error) {
    console.error(`Error fetching logged exercises for ${date}:`, error);
    return null;
  }
}

/**
 * Log a new exercise session
 * Mutation: /loggedExercises/$uid/$date/$exerciseLogId
 */
export async function addLoggedExercise(db: Database, uid: string, log: LoggedExercise): Promise<void> {
  const timestamp = Date.now();
  const logData = {
    ...log,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await set(ref(db, `loggedExercises/${uid}/${log.date}/${log.id}`), logData);
}

/**
 * Delete a logged exercise
 * Mutation: /loggedExercises/$uid/$date/$exerciseLogId
 */
export async function deleteLoggedExercise(db: Database, uid: string, date: string, exerciseLogId: string): Promise<void> {
  await set(ref(db, `loggedExercises/${uid}/${date}/${exerciseLogId}`), null);
}

// ============================================================================
// WEIGHT QUERIES
// ============================================================================

/**
 * Get all weight entries for a user
 * Query: /weights/$uid
 * Performance: O(k) where k is number of weight entries
 */
export async function getWeightEntries(db: Database, uid: string): Promise<Record<string, WeightEntry> | null> {
  try {
    const snapshot = await get(ref(db, `weights/${uid}`));
    return snapshot.exists() ? (snapshot.val() as Record<string, WeightEntry>) : null;
  } catch (error) {
    console.error(`Error fetching weight entries:`, error);
    return null;
  }
}

/**
 * Get weight entries in a date range
 * Query: /weights/$uid with orderByChild on date
 * Performance: O(log n) lookup + O(k) for k days
 */
export async function getWeightEntriesInRange(
  db: Database,
  uid: string,
  startDate: string,
  endDate: string,
): Promise<Record<string, WeightEntry>> {
  try {
    const weightsRef = ref(db, `weights/${uid}`);
    const weightsQuery = query(weightsRef, orderByChild('date'), startAt(startDate), endAt(endDate));
    const snapshot = await get(weightsQuery);
    return snapshot.exists() ? (snapshot.val() as Record<string, WeightEntry>) : {};
  } catch (error) {
    console.error(`Error fetching weight entries for range ${startDate} to ${endDate}:`, error);
    return {};
  }
}

/**
 * Add a weight entry
 * Mutation: /weights/$uid/$weightEntryId
 */
export async function addWeightEntry(db: Database, uid: string, entry: WeightEntry): Promise<void> {
  const timestamp = Date.now();
  const entryData = {
    ...entry,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await set(ref(db, `weights/${uid}/${entry.id}`), entryData);
}

// ============================================================================
// USER GOAL QUERIES
// ============================================================================

/**
 * Get active user goal
 * Query: /goals/$uid
 * Performance: O(1) - Direct key lookup
 */
export async function getUserGoal(db: Database, uid: string): Promise<UserGoal | null> {
  try {
    const snapshot = await get(ref(db, `goals/${uid}`));
    return snapshot.exists() ? (snapshot.val() as UserGoal) : null;
  } catch (error) {
    console.error(`Error fetching user goal:`, error);
    return null;
  }
}

/**
 * Create or update user goal
 * Mutation: /goals/$uid
 */
export async function saveUserGoal(db: Database, uid: string, goal: UserGoal): Promise<void> {
  const timestamp = Date.now();
  const goalData = {
    ...goal,
    updatedAt: timestamp,
  };
  await set(ref(db, `goals/${uid}`), goalData);
}

// ============================================================================
// FOOD ITEM QUERIES
// ============================================================================

/**
 * Get food item by ID
 * Query: /foodItems/$foodItemId
 * Performance: O(1) - Direct key lookup
 */
export async function getFoodItem(db: Database, foodItemId: string): Promise<FoodItem | null> {
  try {
    const snapshot = await get(ref(db, `foodItems/${foodItemId}`));
    return snapshot.exists() ? (snapshot.val() as FoodItem) : null;
  } catch (error) {
    console.error(`Error fetching food item ${foodItemId}:`, error);
    return null;
  }
}

/**
 * Save a food item (create or update)
 * Mutation: /foodItems/$foodItemId
 */
export async function saveFoodItem(db: Database, foodItem: FoodItem): Promise<void> {
  const timestamp = Date.now();
  const foodData = {
    ...foodItem,
    updatedAt: timestamp,
  };
  await set(ref(db, `foodItems/${foodItem.id}`), foodData);
}

/**
 * Get food cache entry (result of a prior USDA/barcode lookup)
 * Query: /foodCache/$normalizedQuery
 * Performance: O(1) - Direct key lookup
 */
export async function getFoodCacheEntry(db: Database, query: string): Promise<FoodItem | null> {
  try {
    const normalized = normalizeFoodQuery(query);
    const snapshot = await get(ref(db, `foodCache/${normalized}`));
    return snapshot.exists() ? (snapshot.val() as FoodItem) : null;
  } catch (error) {
    console.error(`Error fetching food cache for "${query}":`, error);
    return null;
  }
}

/**
 * Save food to cache after a successful API lookup
 * Mutation: /foodCache/$normalizedQuery
 */
export async function saveFoodCacheEntry(db: Database, query: string, food: FoodItem): Promise<void> {
  const normalized = normalizeFoodQuery(query);
  const timestamp = Date.now();
  const cacheEntry = {
    ...food,
    updatedAt: timestamp,
  };
  await set(ref(db, `foodCache/${normalized}`), cacheEntry);
}

// ============================================================================
// FRIDGE INVENTORY QUERIES
// ============================================================================

/**
 * Get current fridge inventory for a user
 * Query: /fridgeInventory/$uid
 * Performance: O(1) - Direct key lookup
 */
export async function getFridgeInventory(db: Database, uid: string): Promise<Record<string, FridgeItem> | null> {
  try {
    const snapshot = await get(ref(db, `fridgeInventory/${uid}`));
    return snapshot.exists() ? (snapshot.val() as Record<string, FridgeItem>) : null;
  } catch (error) {
    console.error(`Error fetching fridge inventory:`, error);
    return null;
  }
}

/**
 * Add item to fridge inventory
 * Mutation: /fridgeInventory/$uid/$fridgeItemId
 */
export async function addFridgeItem(db: Database, uid: string, item: FridgeItem): Promise<void> {
  const timestamp = Date.now();
  const itemData = {
    ...item,
    updatedAt: timestamp,
  };
  await set(ref(db, `fridgeInventory/${uid}/${item.id}`), itemData);
}

/**
 * Update fridge item quantity or expiration
 * Mutation: /fridgeInventory/$uid/$fridgeItemId
 */
export async function updateFridgeItem(db: Database, uid: string, fridgeItemId: string, updates: Partial<FridgeItem>): Promise<void> {
  const timestamp = Date.now();
  await update(ref(db, `fridgeInventory/${uid}/${fridgeItemId}`), {
    ...updates,
    updatedAt: timestamp,
  });
}

/**
 * Remove item from fridge inventory
 * Mutation: /fridgeInventory/$uid/$fridgeItemId
 */
export async function removeFridgeItem(db: Database, uid: string, fridgeItemId: string): Promise<void> {
  await set(ref(db, `fridgeInventory/${uid}/${fridgeItemId}`), null);
}

// ============================================================================
// USER PREFERENCES QUERIES (for meal planner agent)
// ============================================================================

export interface UserPreferences {
  allergies: string[];
  dietaryRestrictions: string[];
  budgetPerMeal: number; // USD
  updatedAt: number;
}

/**
 * Get user's dietary preferences (allergies, restrictions, budget)
 * Query: /userPreferences/$uid
 * Performance: O(1) - Direct key lookup
 */
export async function getUserPreferences(db: Database, uid: string): Promise<UserPreferences | null> {
  try {
    const snapshot = await get(ref(db, `userPreferences/${uid}`));
    return snapshot.exists() ? (snapshot.val() as UserPreferences) : null;
  } catch (error) {
    console.error(`Error fetching user preferences:`, error);
    return null;
  }
}

/**
 * Save user preferences
 * Mutation: /userPreferences/$uid
 */
export async function saveUserPreferences(
  db: Database,
  uid: string,
  prefs: UserPreferences
): Promise<void> {
  const timestamp = Date.now();
  const prefsData = {
    ...prefs,
    updatedAt: timestamp,
  };
  await set(ref(db, `userPreferences/${uid}`), prefsData);
}

// ============================================================================
// AGENT LOG QUERIES (episodic memory for meal planner)
// ============================================================================

export interface MealPlannerLog {
  timestamp: number;
  mealId: string;
  suggestion: string; // recipe title or description
  userFeedback: "accepted" | "rejected" | "rated";
  rating?: number; // 1-5 if rated
  guardrailFlags?: string[]; // which checks were flagged
}

/**
 * Log a meal planner suggestion (episodic memory for learning)
 * Mutation: /agentLog/$uid/$timestamp
 */
export async function logMealPlannerSuggestion(db: Database, uid: string, log: MealPlannerLog): Promise<void> {
  await set(ref(db, `agentLog/${uid}/${log.timestamp}`), log);
}

/**
 * Get agent logs for a user (for learning/bias adjustment)
 * Query: /agentLog/$uid with orderByChild on timestamp
 * Performance: O(log n) lookup + O(k) for k logs
 */
export async function getAgentLogs(db: Database, uid: string, days: number = 7): Promise<MealPlannerLog[]> {
  try {
    const startTime = Date.now() - days * 24 * 60 * 60 * 1000;
    const agentRef = ref(db, `agentLog/${uid}`);
    const agentQuery = query(agentRef, orderByChild("timestamp"), startAt(startTime));
    const snapshot = await get(agentQuery);

    if (!snapshot.exists()) {
      return [];
    }

    return Object.values(snapshot.val() as Record<string, MealPlannerLog>);
  } catch (error) {
    console.error(`Error fetching agent logs:`, error);
    return [];
  }
}

// ============================================================================
// ADMIN OPERATIONS (Cloud Functions)
// ============================================================================

/**
 * Admin function to recalculate analytics for a date
 *
 * Called by Cloud Function after meal changes, or batch job for backfill.
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param date ISO date string (YYYY-MM-DD)
 */
export async function recalculateDailyAnalytics(db: Database, uid: string, date: string): Promise<void> {
  const meals = await getMealsForDate(db, uid, date);
  const analytics = calculateAnalyticsFromMeals(date, meals);
  await saveDailyAnalytics(db, uid, analytics);
}

/**
 * Admin function to recalculate quota for a date
 *
 * Called by Cloud Function after meal changes.
 *
 * @param db Firebase Realtime Database instance
 * @param uid Firebase Auth UID
 * @param date ISO date string (YYYY-MM-DD)
 * @param tier User's subscription tier
 */
export async function recalculateDailyQuota(db: Database, uid: string, date: string, tier: SubscriptionTier): Promise<void> {
  const mealCount = await getMealCountForDate(db, uid, date);
  const limit = getMealLimit(tier);
  await updateDailyQuota(db, uid, date, mealCount, limit);
}
