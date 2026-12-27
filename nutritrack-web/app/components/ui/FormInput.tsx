interface FormInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export function FormInput({
  label,
  error,
  helperText,
  className,
  ...props
}: FormInputProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-sm font-semibold text-black/70 dark:text-white/70">
          {label}
        </label>
      )}
      <input
        className={`w-full rounded border px-3 py-2 bg-transparent transition-colors ${
          error
            ? "border-red-500 focus:border-red-600"
            : "border-black/20 dark:border-white/25 focus:border-green-600"
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
      {helperText && (
        <p className="text-xs text-black/60 dark:text-white/60">{helperText}</p>
      )}
    </div>
  );
}
