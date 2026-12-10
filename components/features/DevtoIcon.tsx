// components/features/DevtoIcon.tsx
// Simple "DEV" lettermark that inherits the text colour (text-white on the
// coloured badge), like the other platform icons. Swap it for the official
// logo image the same way you did for Bluesky if you prefer.
export function DevtoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <text
        x="12"
        y="15.5"
        textAnchor="middle"
        fontSize="9"
        fontWeight="800"
        fontFamily="Arial, Helvetica, sans-serif"
        fill="currentColor"
      >
        DEV
      </text>
    </svg>
  );
}