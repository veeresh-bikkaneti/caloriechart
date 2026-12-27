import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MacroRing } from './MacroRing';

describe('MacroRing', () => {
    it('shows consumed vs target calories', () => {
        render(
            <MacroRing
                consumed={{ protein: 80, carbs: 100, fat: 30 }}
                targets={{ protein: 150, carbs: 200, fat: 65 }}
                caloriesConsumed={1200}
                caloriesTarget={2000}
            />
        );
        expect(screen.getByText('1200')).toBeInTheDocument();
        expect(screen.getByText('of 2000 kcal')).toBeInTheDocument();
        expect(screen.getByText('80/150g')).toBeInTheDocument();
    });

    it('falls back to safe defaults for NaN inputs', () => {
        render(
            <MacroRing
                consumed={{ protein: NaN, carbs: 0, fat: 0 }}
                targets={{ protein: 0, carbs: 0, fat: 0 }}
                caloriesConsumed={NaN}
                caloriesTarget={0}
            />
        );
        expect(screen.getByText('of 0 kcal')).toBeInTheDocument();
        expect(screen.getAllByText('0/100g')).toHaveLength(3);
    });
});
