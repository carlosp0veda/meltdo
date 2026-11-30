// The logo's stroke colors, in the order they appear in the "ms" mark.
const STRIPE = [
  "bg-melt-sky",
  "bg-melt-sun",
  "bg-melt-navy",
  "bg-melt-magenta",
  "bg-melt-red",
  "bg-melt-orange",
  "bg-melt-teal",
];

export function BrandStripe({ className = "h-1" }: { className?: string }) {
  return (
    <div aria-hidden className={`flex w-full overflow-hidden ${className}`}>
      {STRIPE.map((color) => (
        <span key={color} className={`flex-1 ${color}`} />
      ))}
    </div>
  );
}
