import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import type { Macros } from '../../types';

interface MacroRingProps {
    consumed: Macros;
    targets: Macros;
    caloriesConsumed: number;
    caloriesTarget: number;
}

export function MacroRing({ consumed, targets, caloriesConsumed, caloriesTarget }: MacroRingProps) {
    const safeCaloriesConsumed = isNaN(caloriesConsumed) ? 0 : caloriesConsumed;
    const safeCaloriesTarget = isNaN(caloriesTarget) || caloriesTarget === 0 ? 2000 : caloriesTarget;

    const calorieData = [
        { name: 'Consumed', value: safeCaloriesConsumed, color: '#22c55e' }, // green-500
        { name: 'Remaining', value: Math.max(0, safeCaloriesTarget - safeCaloriesConsumed), color: '#f3f4f6' },
    ];

    return (
        <div className="flex flex-col items-center p-4 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-border">
            <div className="h-64 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={calorieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            startAngle={90}
                            endAngle={-270}
                            dataKey="value"
                            stroke="none"
                            cornerRadius={10}
                        >
                            {calorieData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </Pie>
                    </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-3xl font-bold text-foreground">{caloriesConsumed}</span>
                    <span className="text-sm text-muted-foreground">of {caloriesTarget} kcal</span>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-4 w-full mt-4">
                <MacroItem label="Protein" current={consumed.protein} target={targets.protein} color="bg-blue-500" />
                <MacroItem label="Carbs" current={consumed.carbs} target={targets.carbs} color="bg-red-500" />
                <MacroItem label="Fat" current={consumed.fat} target={targets.fat} color="bg-yellow-500" />
            </div>
        </div>
    );
}

function MacroItem({ label, current, target, color }: { label: string, current: number, target: number, color: string }) {
    const safeCurrent = isNaN(current) ? 0 : Math.round(current);
    const safeTarget = isNaN(target) || target === 0 ? 100 : Math.round(target);
    const percent = safeTarget > 0 ? Math.min(100, (safeCurrent / safeTarget) * 100) : 0;
    return (
        <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
                <span className="font-medium">{label}</span>
                <span className="text-muted-foreground">{safeCurrent}/{safeTarget}g</span>
            </div>
            <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                <div className={`h-full ${color} transition-all duration-500`} style={{ width: `${percent}%` }} />
            </div>
        </div>
    );
}
