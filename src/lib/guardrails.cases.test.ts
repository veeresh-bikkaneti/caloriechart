// Golden cases for the guardrail engine. A port to C# must give the same answers.
// `it.fails` marks a KNOWN GAP: when you fix one, it turns red. Change it to `it`. Never add new ones.
import { describe, expect, it } from 'vitest';
import { evaluateGuardrails } from './guardrails';
import type { DailyLog, Goal, MealEntry, UserProfile } from '../types';

const user = (goal: Goal, extra: Partial<UserProfile> = {}): UserProfile => ({
    name: 'Test', age: 30, weight: 70, height: 170, gender: 'female', activityLevel: 'moderate',
    goal, tdee: 2500, macroTargets: { protein: 150, carbs: 200, fat: 65 }, ...extra,
});
const meal = (name: string, calories: number): MealEntry => ({
    id: '1', foodId: '1', quantity: 1, mealType: 'lunch',
    food: { id: '1', name, calories, macros: { protein: 0, carbs: 0, fat: 0 }, servingSize: '1', qualityScore: 50 },
});
const empty: DailyLog = { date: '2026-01-01', entries: [], waterIntake: 0 };
const status = (id: string, entry: MealEntry, who: UserProfile) =>
    evaluateGuardrails(entry, empty, who).checks.find((c) => c.id === id)?.status;

describe('guardrail golden cases', () => {
    it('blocks an allergen named in the food', () => {
        expect(status('allergy', meal('Peanut bar', 200), user('maintain', { allergies: ['peanut'] }))).toBe('blocked');
    });
    it('blocks one meal bigger than the daily target', () => {
        expect(status('timeline', meal('Feast', 3000), user('maintain'))).toBe('blocked');
    });
    it('warns below the calorie floor', () => {
        expect(status('calorie_floor', meal('Snack', 100), user('maintain'))).toBe('warning');
    });
    it.fails('KNOWN GAP H1.4: catches an allergen that is not in the product name', () => {
        expect(status('allergy', meal('Pad Thai', 600), user('maintain', { allergies: ['peanut'] }))).not.toBe('pass');
    });
    it.fails('KNOWN GAP H1.8: a cut goal is judged against less than maintenance', () => {
        expect(status('macro', meal('Big day', 2500), user('cut'))).not.toBe('pass');
    });
});
