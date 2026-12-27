import type { DailyLog, Gender, Goal, MealEntry, Macros, UserProfile } from '../types';

export type GuardrailStatus = 'pass' | 'warning' | 'blocked';
export type GuardrailCheckId = 'allergy' | 'macro' | 'budget' | 'timeline' | 'nutrition' | 'calorie_floor' | 'fitness_timeline';

export interface GuardrailCheck {
    id: GuardrailCheckId;
    status: GuardrailStatus;
    message: string;
}

export interface GuardrailResult {
    blocked: boolean;
    checks: GuardrailCheck[];
}

// weeklySpentUSD: total spend in the current ISO week for days BEFORE today.
// Today's spend is already captured via log.entries in checkBudget.
// weightHistory: sorted or unsorted array of weight entries supplied by caller.
export interface GuardrailContext {
    weeklySpentUSD?: number;
    weightHistory?: { date: string; weightKg: number }[];
}

function mealTotalCalories(entry: MealEntry): number {
    return entry.food.calories * entry.quantity;
}

function dayConsumed(log: DailyLog): { macros: Macros; calories: number } {
    return log.entries.reduce(
        (acc, e) => ({
            macros: {
                protein: acc.macros.protein + e.food.macros.protein * e.quantity,
                carbs: acc.macros.carbs + e.food.macros.carbs * e.quantity,
                fat: acc.macros.fat + e.food.macros.fat * e.quantity,
            },
            calories: acc.calories + mealTotalCalories(e),
        }),
        { macros: { protein: 0, carbs: 0, fat: 0 }, calories: 0 }
    );
}

// 1. Allergy — hard block, no amber. Matches DESIGN.md.
function checkAllergy(entry: MealEntry, user: UserProfile): GuardrailCheck {
    const allergies = (user.allergies ?? []).map((a) => a.toLowerCase());
    const name = entry.food.name.toLowerCase();
    const hit = allergies.find((a) => name.includes(a));
    return hit
        ? { id: 'allergy', status: 'blocked', message: `Contains allergen: ${hit}` }
        : { id: 'allergy', status: 'pass', message: 'No allergens detected' };
}

// Proposed: product-policy heuristics — no ADA/ACSM/AND guideline uses %-of-TDEE
// thresholds for general-population safety. Mifflin-St Jeor (source of TDEE) carries
// ±10% error for ~80% of people, so the warning band sits inside estimation noise.
// Validate against clinical guidelines before shipping. RD sign-off required to
// remove any Proposed: tag below.
const MAINTAIN_THRESHOLDS = { warn: 0.10 as const, block: 0.25 as const }; // Proposed

const MACRO_THRESHOLDS: Record<Goal, { warn: number | null; block: number }> = {
    maintain: MAINTAIN_THRESHOLDS,
    // Proposed: no warn tier — surplus is the goal; 50% block is the only ceiling.
    // "Suppress entirely" was explicitly rejected; ceiling kept for safety.
    // Flag for RD review before ship.
    bulk: { warn: null, block: 0.50 }, // Proposed
    // Proposed: DECISION REQUIRED before ship — using maintain as a fallback,
    // not a chosen value. Remove this comment once RD signs off on real thresholds.
    cut: MAINTAIN_THRESHOLDS,
};

// 2. Macro overage — thresholds keyed to user.goal (see MACRO_THRESHOLDS above).
function checkMacro(entry: MealEntry, log: DailyLog, user: UserProfile): GuardrailCheck {
    const target = user.tdee || 2000;
    const totalAfter = dayConsumed(log).calories + mealTotalCalories(entry);
    const overPct = (totalAfter - target) / target;
    const { warn, block } = MACRO_THRESHOLDS[user.goal];

    if (overPct > block) {
        return { id: 'macro', status: 'blocked', message: `${Math.round(overPct * 100)}% over daily calorie target (override to confirm)` };
    }
    if (warn !== null && overPct > warn) {
        return { id: 'macro', status: 'warning', message: `${Math.round(overPct * 100)}% over daily calorie target` };
    }
    return { id: 'macro', status: 'pass', message: 'Within daily macro target' };
}

// 3. Budget — under daily cap → pass. Over daily cap, under weekly cap → warning.
//    Over both caps → block. weeklyBudgetUSD is optional; falls back to warn-only
//    when not set (original behavior).
function checkBudget(entry: MealEntry, log: DailyLog, user: UserProfile, context: GuardrailContext): GuardrailCheck {
    if (user.dailyBudgetUSD == null) {
        return { id: 'budget', status: 'pass', message: 'No budget set' };
    }
    const cost = entry.food.costUSD ?? 0;
    const spentToday = log.entries.reduce((sum, e) => sum + (e.food.costUSD ?? 0) * e.quantity, 0);
    const totalTodayAfter = spentToday + cost * entry.quantity;
    const overDaily = totalTodayAfter - user.dailyBudgetUSD;

    if (overDaily <= 0) {
        return { id: 'budget', status: 'pass', message: 'Within daily budget' };
    }

    if (user.weeklyBudgetUSD != null) {
        const weeklyTotalAfter = (context.weeklySpentUSD ?? 0) + totalTodayAfter;
        if (weeklyTotalAfter > user.weeklyBudgetUSD) {
            return { id: 'budget', status: 'blocked', message: `$${(weeklyTotalAfter - user.weeklyBudgetUSD).toFixed(2)} over weekly budget` };
        }
        return { id: 'budget', status: 'warning', message: `$${overDaily.toFixed(2)} over daily budget (within weekly budget)` };
    }

    return { id: 'budget', status: 'warning', message: `$${overDaily.toFixed(2)} over daily budget` };
}

// 4. Timeline — hard block if a single meal alone exceeds the full daily target, no amber.
function checkTimeline(entry: MealEntry, user: UserProfile): GuardrailCheck {
    const target = user.tdee || 2000;
    const mealCals = mealTotalCalories(entry);
    return mealCals > target
        ? { id: 'timeline', status: 'blocked', message: `Single meal (${Math.round(mealCals)} cal) exceeds full daily target (${target} cal)` }
        : { id: 'timeline', status: 'pass', message: 'Fits daily timeline' };
}

// 5. Nutrition score — logged only, never blocks or warns visually (DESIGN.md).
function checkNutrition(entry: MealEntry): GuardrailCheck {
    return { id: 'nutrition', status: 'pass', message: `Quality score ${entry.food.qualityScore}` };
}

// Proposed: low end of the 2013 AHA/ACC/TOS prescribed weight-loss range.
// The same guideline's <800 kcal/day line requires explicit clinical supervision —
// decide which behavior you actually want. RD sign-off required.
// WARNING: fires on any partial day where cumulative logged intake is below the
// floor — including after the very first meal. A trigger condition (end-of-day
// only? Nth meal?) may be desirable and needs a decision alongside RD sign-off.
const CALORIE_FLOOR: Record<Gender, number> = {
    female: 1200, // Proposed
    male:   1500, // Proposed
};

// 6. Calorie floor — prescription target, not a clinical floor; RD sign-off required.
function checkCalorieFloor(entry: MealEntry, log: DailyLog, user: UserProfile): GuardrailCheck {
    const floor = CALORIE_FLOOR[user.gender];
    const totalAfter = dayConsumed(log).calories + mealTotalCalories(entry);
    return totalAfter < floor
        ? { id: 'calorie_floor', status: 'warning', message: `Today's total (${Math.round(totalAfter)} kcal) is below the ${floor} kcal minimum` }
        : { id: 'calorie_floor', status: 'pass', message: 'Above minimum calorie floor' };
}

// Proposed: ACSM recommends 0.5–1 kg/wk weight loss, 0.25–0.5 kg/wk muscle gain.
// Midpoints used. RD sign-off required before removing Proposed: tags.
const PLANNED_RATE_KG_PER_WEEK: Record<'cut' | 'bulk', number> = {
    cut:  0.75,   // Proposed
    bulk: 0.375,  // Proposed
};
// Proposed: N=3 minimum entries for trend reliability. No clinical standard governs this threshold.
const PACE_MIN_ENTRIES = 3; // Proposed
// Proposed: warn when actualRate falls below this fraction of plannedRate. RD sign-off required.
const PACE_RATIO_WARN = 0.25; // Proposed

// 7. Fitness timeline — warn when actual weight-change rate lags planned rate by > PACE_RATIO_WARN.
//    No-op for maintain goal or fewer than PACE_MIN_ENTRIES entries. Caller supplies weightHistory.
function checkFitnessTimeline(user: UserProfile, context: GuardrailContext): GuardrailCheck {
    if (user.goal === 'maintain') {
        return { id: 'fitness_timeline', status: 'pass', message: 'Pace check not applicable for maintain goal' };
    }
    const history = context.weightHistory;
    if (!history || history.length < PACE_MIN_ENTRIES) {
        return { id: 'fitness_timeline', status: 'pass', message: `Need at least ${PACE_MIN_ENTRIES} weight entries for pace check` };
    }
    const sorted = [...history].sort((a, b) => a.date.localeCompare(b.date));
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const daysDiff = (new Date(last.date).getTime() - new Date(first.date).getTime()) / (1000 * 60 * 60 * 24);
    if (daysDiff < 1) {
        return { id: 'fitness_timeline', status: 'pass', message: 'Insufficient time span for pace check' };
    }
    const actualRatePerWeek = Math.abs(last.weightKg - first.weightKg) / (daysDiff / 7);
    const plannedRate = PLANNED_RATE_KG_PER_WEEK[user.goal];
    return actualRatePerWeek / plannedRate < PACE_RATIO_WARN
        ? { id: 'fitness_timeline', status: 'warning', message: `Weight change pace (${actualRatePerWeek.toFixed(2)} kg/wk) is below ${Math.round(PACE_RATIO_WARN * 100)}% of planned rate (${plannedRate} kg/wk)` }
        : { id: 'fitness_timeline', status: 'pass', message: `On pace: ${actualRatePerWeek.toFixed(2)} kg/wk vs ${plannedRate} kg/wk planned` };
}

export function evaluateGuardrails(entry: MealEntry, log: DailyLog, user: UserProfile, context: GuardrailContext = {}): GuardrailResult {
    const checks = [
        checkAllergy(entry, user),
        checkMacro(entry, log, user),
        checkBudget(entry, log, user, context),
        checkTimeline(entry, user),
        checkNutrition(entry),
        checkCalorieFloor(entry, log, user),
        checkFitnessTimeline(user, context),
    ];
    return { blocked: checks.some((c) => c.status === 'blocked'), checks };
}
