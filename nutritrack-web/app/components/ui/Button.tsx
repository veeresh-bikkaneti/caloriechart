import { ReactNode } from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
  ...props
}: ButtonProps) {
  const baseStyles =
    "rounded font-semibold transition-colors inline-flex items-center justify-center gap-2";

  const variantStyles = {
    primary: "bg-green-600 text-white hover:bg-green-700 disabled:opacity-50",
    secondary: "bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 disabled:opacity-50",
    outline:
      "border border-black/20 dark:border-white/25 hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-50",
    ghost: "hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-50",
  };

  const sizeStyles = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2 text-base",
    lg: "px-6 py-3 text-lg",
  };

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
