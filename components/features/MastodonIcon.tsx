// components/features/MastodonIcon.tsx
// Speech bubble with an "m", drawn in the current text colour (text-white on
// the purple badge). Swap it for the official logo image the same way you did
// for Bluesky if you prefer.
export function MastodonIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="3" y="3.5" width="18" height="14" rx="5.5" fill="currentColor" />
      <path d="M8 17l-1.6 3.6L12 17z" fill="currentColor" />
      <text
        x="12"
        y="14"
        textAnchor="middle"
        fontSize="10"
        fontWeight="800"
        fontFamily="Arial, Helvetica, sans-serif"
        fill="#6364FF"
      >
        m
      </text>
    </svg>
  );
}