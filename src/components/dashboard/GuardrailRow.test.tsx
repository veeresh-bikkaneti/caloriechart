import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GuardrailRow } from './GuardrailRow';
import type { GuardrailCheck } from '../../lib/guardrails';

function check(overrides: Partial<GuardrailCheck>): GuardrailCheck {
    return { id: 'macro', status: 'pass', message: 'Within daily macro target', ...overrides };
}

describe('GuardrailRow', () => {
    it('renders a passing check with an accessible label', () => {
        render(<GuardrailRow check={check({ status: 'pass' })} />);
        expect(screen.getByLabelText('passed')).toBeInTheDocument();
        expect(screen.getByText('Within daily macro target')).toBeInTheDocument();
    });

    it('renders a blocked check with an accessible label', () => {
        render(<GuardrailRow check={check({ id: 'allergy', status: 'blocked', message: 'Contains allergen: peanut' })} />);
        expect(screen.getByLabelText('blocked')).toBeInTheDocument();
        expect(screen.getByText('Contains allergen: peanut')).toBeInTheDocument();
    });

    it('renders a warning check with an accessible label', () => {
        render(<GuardrailRow check={check({ id: 'budget', status: 'warning', message: '$5.00 over daily budget' })} />);
        expect(screen.getByLabelText('warning')).toBeInTheDocument();
    });
});
