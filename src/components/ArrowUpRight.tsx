/** Vector arrow (the ↗ text character renders as a coloured emoji on iOS). */
export function ArrowUpRight({ className = "h-[1em] w-[1em]" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      focusable="false"
      className={`inline-block shrink-0 align-[-0.12em] ${className}`}
    >
      <path
        d="M7 17L17 7M8 7h9v9"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
