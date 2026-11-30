/**
 * A check mark drawn the way the Melt Studio logo draws letters: rounded strokes
 * in logo colors that overlap at the joints.
 */
export function BrandMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={className}>
      <g strokeWidth={3.4} strokeLinecap="round">
        <path d="M4 12.8 9.4 18" stroke="#27B5E9" />
        <path d="M9.4 18 14.6 12" stroke="#D13D96" />
        <path d="M14.6 12 20 5.8" stroke="#FDB619" />
      </g>
    </svg>
  );
}
