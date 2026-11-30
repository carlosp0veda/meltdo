import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";

export const fieldClass =
  "w-full rounded-lg border border-field bg-surface px-3.5 text-[15px] text-ink placeholder:text-muted/70 transition-shadow focus:border-melt-sky focus:outline-none focus:ring-4 focus:ring-melt-sky/20 aria-invalid:border-danger aria-invalid:focus:ring-melt-red/15";

export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`h-11 ${fieldClass} ${className}`} {...props} />;
}

export function Textarea({ className = "", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`py-2.5 ${fieldClass} ${className}`} {...props} />;
}
