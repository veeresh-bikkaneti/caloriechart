import { describe, it, expect } from 'vitest';
import { calculateBMR, calculateTDEE, calculateTargetCalories, calculateMacros } from './nutrition-calculator';

describe('calculateBMR', () => {
    it('applies the male offset', () => {
        expect(calculateBMR(70, 175, 30, 'male')).toBeCloseTo(1648.75);
    });

    it('applies the female offset', () => {
        expect(calculateBMR(70, 175, 30, 'female')).toBeCloseTo(1482.75);
    });
});

describe('calculateTDEE', () => {
    it('scales BMR by activity multiplier', () => {
        expect(calculateTDEE(1600, 'sedentary')).toBe(1920);
        expect(calculateTDEE(1600, 'very_active')).toBe(3040);
    });
});

describe('calculateTargetCalories', () => {
    it('applies a deficit for cut', () => {
        expect(calculateTargetCalories(2500, 'cut')).toBe(2000);
    });
    it('leaves maintain unchanged', () => {
        expect(calculateTargetCalories(2500, 'maintain')).toBe(2500);
    });
    it('applies a surplus for bulk', () => {
        expect(calculateTargetCalories(2500, 'bulk')).toBe(2750);
    });
});

describe('calculateMacros', () => {
    it('splits calories per goal ratios and sums back to ~target calories', () => {
        const macros = calculateMacros(2000, 'cut');
        const kcal = macros.protein * 4 + macros.carbs * 4 + macros.fat * 9;
        expect(kcal).toBeGreaterThan(1950);
        expect(kcal).toBeLessThan(2050);
    });

    it('gives bulk more carbs than cut at the same calories', () => {
        const cut = calculateMacros(2000, 'cut');
        const bulk = calculateMacros(2000, 'bulk');
        expect(bulk.carbs).toBeGreaterThan(cut.carbs);
    });
});
