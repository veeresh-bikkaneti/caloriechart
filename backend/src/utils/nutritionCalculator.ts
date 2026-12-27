// Nutrition calculation utilities (same as frontend)

type Gender = 'male' | 'female';
type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
type Goal = 'cut' | 'maintain' | 'bulk';

interface Macros {
    protein: number;
    carbs: number;
    fat: number;
}

/**
 * Calculate Basal Metabolic Rate using Mifflin-St Jeor equation
 */
export function calculateBMR(weight: number, height: number, age: number, gender: Gender): number {
    const baseCalc = 10 * weight + 6.25 * height - 5 * age;
    return gender === 'male' ? baseCalc + 5 : baseCalc - 161;
}

/**
 * Calculate Total Daily Energy Expenditure
 */
export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
    const multipliers: Record<ActivityLevel, number> = {
        sedentary: 1.2,
        light: 1.375,
        moderate: 1.55,
        active: 1.725,
        very_active: 1.9,
    };
    return Math.round(bmr * multipliers[activityLevel]);
}

/**
 * Calculate macro targets based on goal
 */
export function calculateMacros(tdee: number, goal: Goal): Macros {
    const goalModifiers: Record<Goal, number> = {
        cut: 0.85,
        maintain: 1.0,
        bulk: 1.15,
    };

    const targetCalories = Math.round(tdee * goalModifiers[goal]);

    // Macro ratios based on goal
    const ratios: Record<Goal, { protein: number; carbs: number; fat: number }> = {
        cut: { protein: 0.35, carbs: 0.35, fat: 0.30 },
        maintain: { protein: 0.30, carbs: 0.40, fat: 0.30 },
        bulk: { protein: 0.25, carbs: 0.50, fat: 0.25 },
    };

    const ratio = ratios[goal];

    return {
        protein: Math.round((targetCalories * ratio.protein) / 4),
        carbs: Math.round((targetCalories * ratio.carbs) / 4),
        fat: Math.round((targetCalories * ratio.fat) / 9),
    };
}
