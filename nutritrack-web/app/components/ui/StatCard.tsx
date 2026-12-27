interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  variant?: "default" | "highlight";
}

export function StatCard({
  label,
  value,
  unit,
  variant = "default",
}: StatCardProps) {
  return (
    <div
      className={`rounded-lg border p-4 space-y-1 ${
        variant === "highlight"
          ? "border-green-600 bg-green-50 dark:bg-green-950/20"
          : "border-black/10 dark:border-white/15"
      }`}
    >
      <p className="text-sm text-black/60 dark:text-white/60">{label}</p>
      <p className="text-3xl font-bold">{value}</p>
      {unit && (
        <p className="text-xs text-black/50 dark:text-white/50">{unit}</p>
      )}
    </div>
  );
}
