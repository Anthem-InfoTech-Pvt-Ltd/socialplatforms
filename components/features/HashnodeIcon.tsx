// components/features/HashnodeIcon.tsx
// Rounded diamond with a round cut-out, drawn in the current text colour
// (text-white on the blue badge). Swap it for the official logo image the same
// way you did for Bluesky if you prefer.
export function HashnodeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect
        x="4.5"
        y="4.5"
        width="15"
        height="15"
        rx="4.5"
        transform="rotate(45 12 12)"
        fill="currentColor"
      />
      <circle cx="12" cy="12" r="3.2" fill="#2962FF" />
    </svg>
  );
}