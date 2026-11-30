import type { ButtonHTMLAttributes } from "react";

const VARIANTS = {
  primary: "bg-primary text-primary-ink shadow-sm hover:bg-primary-hover",
  outline: "border border-field bg-surface text-ink hover:bg-canvas",
  ghost: "text-muted hover:bg-canvas hover:text-ink",
  danger: "text-danger hover:bg-melt-red/10",
};

const SIZES = {
  sm: "h-8 px-3 text-xs",
  md: "h-11 px-5 text-sm",
  /** Square button for a single icon. Always pass an aria-label. */
  icon: "size-8",
};

export type ButtonVariant = keyof typeof VARIANTS;

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: keyof typeof SIZES;
}) {
  return (
    <button
      type={type}
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg font-display font-medium transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-melt-sky/35 disabled:pointer-events-none disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    />
  );
}
