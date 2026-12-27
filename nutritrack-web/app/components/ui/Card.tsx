import { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  variant?: "default" | "bordered" | "elevated";
}

export function Card({
  children,
  className,
  variant = "default",
}: CardProps) {
  const variantStyles = {
    default: "rounded-lg border border-black/10 dark:border-white/15 p-6",
    bordered:
      "rounded-lg border-2 border-black/20 dark:border-white/25 p-6",
    elevated: "rounded-lg border border-black/10 dark:border-white/15 p-6 bg-black/3 dark:bg-white/5",
  };

  return (
    <div className={`${variantStyles[variant]} ${className}`}>{children}</div>
  );
}
