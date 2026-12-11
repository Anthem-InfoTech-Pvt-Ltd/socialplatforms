// components/features/GoogleBusinessIcon.tsx
//
// Bluesky logo rendered from /public/image/bluesky.webp.
// Accepts a className like the other social icons, so it can be dropped
// straight into the existing `platformMeta` maps.
type GoogleBusinessIconProps = {
  className?: string;
};

export function GoogleBusinessIcon({ className }: GoogleBusinessIconProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/image/google-my-business-icon.webp"
      alt="Bluesky"
      draggable={false}
      className={`object-contain ${className ?? ''}`}
    />
  );
}