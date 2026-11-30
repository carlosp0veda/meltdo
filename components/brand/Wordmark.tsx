import { BrandMark } from "./BrandMark";

/** "Melt Todos", set like the logo's "Melt Studio": light first word, bold second. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <BrandMark className="size-7" />
      <span className="font-display text-lg tracking-wide text-melt-graphite dark:text-ink">
        <span className="font-light">Melt</span> <span className="font-semibold">Todos</span>
      </span>
    </span>
  );
}
