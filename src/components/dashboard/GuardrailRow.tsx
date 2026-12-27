import { Check, AlertTriangle, X } from 'lucide-react';
import type { GuardrailCheck } from '../../lib/guardrails';

const STYLES: Record<GuardrailCheck['status'], { icon: typeof Check; className: string; label: string }> = {
    pass: { icon: Check, className: 'text-green-600', label: 'passed' },
    warning: { icon: AlertTriangle, className: 'text-amber-600', label: 'warning' },
    blocked: { icon: X, className: 'text-red-600', label: 'blocked' },
};

export function GuardrailRow({ check }: { check: GuardrailCheck }) {
    const { icon: Icon, className, label } = STYLES[check.status];
    return (
        <div className="flex items-center gap-2 text-sm">
            <Icon className={`w-4 h-4 shrink-0 ${className}`} aria-label={label} />
            <span className="capitalize font-medium">{check.id}</span>
            <span className="text-muted-foreground">{check.message}</span>
        </div>
    );
}
