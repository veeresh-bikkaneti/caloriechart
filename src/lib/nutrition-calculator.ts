import type { ActivityLevel, Gender, Goal, Macros } from "../types";

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
};

export const GOAL_MODIFIERS: Record<Goal, number> = {
    cut: 0.8, // 20% deficit
    maintain: 1.0,
    bulk: 1.1, // 10% surplus
};

export function calculateBMR(weight: number, height: number, age: number, gender: Gender): number {
    // Mifflin-St Jeor Equation
    const s = gender === 'male' ? 5 : -161;
    return (10 * weight) + (6.25 * height) - (5 * age) + s;
}

export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
    return Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);
}

export function calculateTargetCalories(tdee: number, goal: Goal): number {
    return Math.round(tdee * GOAL_MODIFIERS[goal]);
}

export function calculateMacros(calories: number, goal: Goal): Macros {
    // Standard splits based on goal
    let ratios = { p: 0.3, f: 0.35, c: 0.35 };

    if (goal === 'cut') {
        ratios = { p: 0.4, f: 0.3, c: 0.3 }; // Higher protein for satiety/muscle retention
    } else if (goal === 'bulk') {
        ratios = { p: 0.3, f: 0.25, c: 0.45 }; // Higher carbs for energy
    }

    return {
        protein: Math.round((calories * ratios.p) / 4),
        fat: Math.round((calories * ratios.f) / 9),
        carbs: Math.round((calories * ratios.c) / 4),
    };
}
