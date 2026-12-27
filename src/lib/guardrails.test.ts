import { describe, it, expect } from 'vitest';
import { evaluateGuardrails } from './guardrails';
import type { DailyLog, FoodItem, MealEntry, UserProfile } from '../types';
import type { GuardrailContext } from './guardrails';

function makeUser(overrides: Partial<UserProfile> = {}): UserProfile {
    return {
        name: 'Test',
        age: 30,
        weight: 70,
        height: 175,
        gender: 'male',
        activityLevel: 'moderate',
        goal: 'maintain',
        tdee: 2000,
        macroTargets: { protein: 150, carbs: 200, fat: 65 },
        ...overrides,
    };
}

function makeFood(overrides: Partial<FoodItem> = {}): FoodItem {
    return {
        id: 'f1',
        name: 'Chicken Breast',
        calories: 300,
        macros: { protein: 40, carbs: 0, fat: 10 },
        servingSize: '100g',
        qualityScore: 85,
        ...overrides,
    };
}

function makeEntry(food: FoodItem, quantity = 1): MealEntry {
    return { id: 'e1', foodId: food.id, food, quantity, mealType: 'lunch' };
}

const emptyLog: DailyLog = { date: '2026-07-31', entries: [], waterIntake: 0 };

describe('evaluateGuardrails - allergy', () => {
    it('blocks a meal containing a known allergen', () => {
        const user = makeUser({ allergies: ['peanut'] });
        const entry = makeEntry(makeFood({ name: 'Peanut Butter Sandwich' }));
        const result = evaluateGuardrails(entry, emptyLog, user);
        expect(result.blocked).toBe(true);
        expect(result.checks.find((c) => c.id === 'allergy')?.status).toBe('blocked');
    });

    it('passes when no allergen matches', () => {
        const user = makeUser({ allergies: ['peanut'] });
        const entry = makeEntry(makeFood());
        const result = evaluateGuardrails(entry, emptyLog, user);
        expect(result.checks.find((c) => c.id === 'allergy')?.status).toBe('pass');
    });
});

describe('evaluateGuardrails - macro overage', () => {
    it('passes within 10% of daily target (maintain)', () => {
        const user = makeUser({ tdee: 2000, goal: 'maintain' });
        const entry = makeEntry(makeFood({ calories: 300 }));
        const result = evaluateGuardrails(entry, emptyLog, user);
        expect(result.checks.find((c) => c.id === 'macro')?.status).toBe('pass');
    });

    it('warns 10-25% over daily target (maintain)', () => {
        const user = makeUser({ tdee: 1000, goal: 'maintain' });
        const entry = makeEntry(makeFood({ calories: 1150 }));
        const result = evaluateGuardrails(entry, emptyLog, user);
        expect(result.checks.find((c) => c.id === 'macro')?.status).toBe('warning');
    });

    it('blocks over 25% over daily target (maintain)', () => {
        const user = makeUser({ tdee: 1000, goal: 'maintain' });
        const entry = makeEntry(makeFood({ calories: 1400 }));
        const result = evaluateGuardrails(entry, emptyLog, user);
        expect(result.blocked).toBe(true);
        expect(result.checks.find((c) => c.id === 'macro')?.status).toBe('blocked');
    });

    it('bulk: no warn tier — passes at 49% over (under block ceiling)', () => {
        const user = makeUser({ tdee: 1000, goal: 'bulk' });
        const entry = makeEntry(makeFood({ calories: 1490 }));
        const result = evaluateGuardrails(entry, emptyLog, user);
        expect(result.checks.find((c) => c.id === 'macro')?.status).toBe('pass');
    });

    it('bulk: blocks at 50%+ over (ceiling enforced)', () => {
        const user = makeUser({ tdee: 1000, goal: 'bulk' });
        const entry = makeEntry(makeFood({ calories: 1510 }));
        const result = evaluateGuardrails(entry, emptyLog, user);
        expect(result.checks.find((c) => c.id === 'macro')?.status).toBe('blocked');
    });

    it('cut: uses maintain fallback thresholds (Proposed: DECISION REQUIRED)', () => {
        const user = makeUser({ tdee: 1000, goal: 'cut' });
        const entry = makeEntry(makeFood({ calories: 1150 }));
        const result = evaluateGuardrails(entry, emptyLog, user);
        // Warns at 15% over — same as maintain while cut decision is pending
        expect(result.checks.find((c) => c.id === 'macro')?.status).toBe('warning');
    });
});

describe('evaluateGuardrails - budget', () => {
    it('passes when no budget is configured', () => {
        const user = makeUser();
        const entry = makeEntry(makeFood({ costUSD: 50 }));
        const result = evaluateGuardrails(entry, emptyLog, user);
        expect(result.checks.find((c) => c.id === 'budget')?.status).toBe('pass');
    });

    it('warns over daily budget when no weekly cap is configured', () => {
        const user = makeUser({ dailyBudgetUSD: 10 });
        const entry = makeEntry(makeFood({ costUSD: 15 }));
        const result = evaluateGuardrails(entry, emptyLog, user);
        const budget = result.checks.find((c) => c.id === 'budget');
        expect(budget?.status).toBe('warning');
        expect(result.blocked).toBe(false);
    });

    it('warns over daily cap but within weekly cap', () => {
        const user = makeUser({ dailyBudgetUSD: 10, weeklyBudgetUSD: 100 });
        const context: GuardrailContext = { weeklySpentUSD: 20 }; // prior days
        const entry = makeEntry(makeFood({ costUSD: 15 }));
        const result = evaluateGuardrails(entry, emptyLog, user, context);
        const budget = result.checks.find((c) => c.id === 'budget');
        expect(budget?.status).toBe('warning');
        expect(result.blocked).toBe(false);
    });

    it('blocks over both daily and weekly cap', () => {
        const user = makeUser({ dailyBudgetUSD: 10, weeklyBudgetUSD: 30 });
        const context: GuardrailContext = { weeklySpentUSD: 25 }; // $25 prior days + $15 today = $40 > $30
        const entry = makeEntry(makeFood({ costUSD: 15 }));
        const result = evaluateGuardrails(entry, emptyLog, user, context);
        const budget = result.checks.find((c) => c.id === 'budget');
        expect(budget?.status).toBe('blocked');
        expect(result.blocked).toBe(true);
    });
});

describe('evaluateGuardrails - timeline', () => {
    it('blocks a single meal that alone exceeds the full daily target', () => {
        const user = makeUser({ tdee: 2000 });
        const entry = makeEntry(makeFood({ calories: 2500 }));
        const result = evaluateGuardrails(entry, emptyLog, user);
        expect(result.blocked).toBe(true);
        expect(result.checks.find((c) => c.id === 'timeline')?.status).toBe('blocked');
    });

    it('never returns a warning for timeline (no amber state)', () => {
        const user = makeUser({ tdee: 2000 });
        const entry = makeEntry(makeFood({ calories: 500 }));
        const result = evaluateGuardrails(entry, emptyLog, user);
        expect(result.checks.find((c) => c.id === 'timeline')?.status).not.toBe('warning');
    });
});

describe('evaluateGuardrails - calorie floor', () => {
    it('warns when female total including entry is below 1200 kcal floor', () => {
        const user = makeUser({ gender: 'female', tdee: 2000 });
        const entry = makeEntry(makeFood({ calories: 100 })); // 0 logged + 100 = 100 < 1200
        const result = evaluateGuardrails(entry, emptyLog, user);
        expect(result.checks.find((c) => c.id === 'calorie_floor')?.status).toBe('warning');
    });

    it('warns when male total including entry is below 1500 kcal floor', () => {
        const user = makeUser({ gender: 'male', tdee: 2000 });
        const entry = makeEntry(makeFood({ calories: 100 })); // 0 logged + 100 = 100 < 1500
        const result = evaluateGuardrails(entry, emptyLog, user);
        expect(result.checks.find((c) => c.id === 'calorie_floor')?.status).toBe('warning');
    });

    it('passes when female total including entry meets or exceeds 1200 kcal floor', () => {
        const user = makeUser({ gender: 'female', tdee: 2000 });
        const logWith1100: DailyLog = { date: '2026-07-31', entries: [makeEntry(makeFood({ calories: 1100 }), 1)], waterIntake: 0 };
        const entry = makeEntry(makeFood({ id: 'f2', calories: 200 })); // 1100 + 200 = 1300 >= 1200
        const result = evaluateGuardrails(entry, logWith1100, user);
        expect(result.checks.find((c) => c.id === 'calorie_floor')?.status).toBe('pass');
    });

    it('passes when male total including entry meets or exceeds 1500 kcal floor', () => {
        const user = makeUser({ gender: 'male', tdee: 2000 });
        const logWith1400: DailyLog = { date: '2026-07-31', entries: [makeEntry(makeFood({ calories: 1400 }), 1)], waterIntake: 0 };
        const entry = makeEntry(makeFood({ id: 'f2', calories: 200 })); // 1400 + 200 = 1600 >= 1500
        const result = evaluateGuardrails(entry, logWith1400, user);
        expect(result.checks.find((c) => c.id === 'calorie_floor')?.status).toBe('pass');
    });

    it('never blocks (warning only)', () => {
        const user = makeUser({ gender: 'female', tdee: 2000 });
        const entry = makeEntry(makeFood({ calories: 100 }));
        const result = evaluateGuardrails(entry, emptyLog, user);
        expect(result.blocked).toBe(false);
        expect(result.checks.find((c) => c.id === 'calorie_floor')?.status).not.toBe('blocked');
    });
});

describe('evaluateGuardrails - nutrition score', () => {
    it('is logged only and never blocks or warns', () => {
        const user = makeUser();
        const entry = makeEntry(makeFood({ qualityScore: 10 }));
        const result = evaluateGuardrails(entry, emptyLog, user);
        expect(result.checks.find((c) => c.id === 'nutrition')?.status).toBe('pass');
    });
});
