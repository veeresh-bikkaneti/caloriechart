import { useStore } from '../store/useStore';
import { MacroRing } from '../components/dashboard/MacroRing';
import { GuardrailRow } from '../components/dashboard/GuardrailRow';
import { evaluateGuardrails } from '../lib/guardrails';
import { Plus } from 'lucide-react';

export function Dashboard() {
    const { user, logs } = useStore();

    if (!user) return null;

    // Defensive: provide defaults if user data is incomplete
    const targetCalories = user.tdee || 2000;
    const targetMacros = user.macroTargets || { protein: 150, carbs: 200, fat: 65 };

    const today = new Date().toISOString().split('T')[0];
    const log = logs[today] || { date: today, entries: [], waterIntake: 0 };

    // ISO week start (Monday) for weekly budget rollover
    const weekStart = (() => {
        const d = new Date(today);
        const day = d.getUTCDay();
        d.setUTCDate(d.getUTCDate() + (day === 0 ? -6 : 1 - day));
        return d.toISOString().split('T')[0];
    })();
    const weeklySpentUSD = Object.entries(logs)
        .filter(([date]) => date >= weekStart && date < today)
        .reduce(
            (sum, [, dayLog]) =>
                sum + dayLog.entries.reduce((s, e) => s + (e.food.costUSD ?? 0) * e.quantity, 0),
            0
        );

    // Calculate totals
    const consumed = log.entries.reduce((acc, entry) => {
        return {
            protein: acc.protein + (entry.food.macros.protein * entry.quantity),
            carbs: acc.carbs + (entry.food.macros.carbs * entry.quantity),
            fat: acc.fat + (entry.food.macros.fat * entry.quantity),
            calories: acc.calories + (entry.food.calories * entry.quantity),
        };
    }, { protein: 0, carbs: 0, fat: 0, calories: 0 });

    return (
        <div className="space-y-6">
            <header>
                <h2 className="text-2xl font-bold">Today's Progress</h2>
                <p className="text-muted-foreground">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            </header>

            <MacroRing
                consumed={consumed}
                targets={targetMacros}
                caloriesConsumed={Math.round(consumed.calories)}
                caloriesTarget={targetCalories}
            />

            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Meals</h3>
                    <button className="text-sm text-primary font-medium flex items-center gap-1">
                        <Plus className="w-4 h-4" /> Log Food
                    </button>
                </div>

                {['breakfast', 'lunch', 'dinner', 'snack'].map((type) => {
                    const meals = log.entries.filter(e => e.mealType === type);
                    if (meals.length === 0) return null;

                    return (
                        <div key={type} className="bg-card border rounded-lg p-4">
                            <h4 className="capitalize font-medium text-muted-foreground mb-2">{type}</h4>
                            <div className="space-y-2">
                                {meals.map(entry => {
                                    const logBeforeEntry = { ...log, entries: log.entries.filter(e => e.id !== entry.id) };
                                    const { checks } = evaluateGuardrails(entry, logBeforeEntry, user, { weeklySpentUSD });
                                    const flagged = checks.filter(c => c.status !== 'pass');

                                    return (
                                        <div key={entry.id} className="space-y-1">
                                            <div className="flex justify-between items-center text-sm">
                                                <span>{entry.food.name} <span className="text-xs text-muted-foreground">x{entry.quantity}</span></span>
                                                <span className="font-mono">{Math.round(entry.food.calories * entry.quantity)} kcal</span>
                                            </div>
                                            {flagged.map(check => (
                                                <GuardrailRow key={check.id} check={check} />
                                            ))}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}

                {log.entries.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground bg-secondary/50 rounded-lg border-dashed border-2">
                        No meals logged yet today.
                    </div>
                )}
            </div>
        </div>
    );
}
