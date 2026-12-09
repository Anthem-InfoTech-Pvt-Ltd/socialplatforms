// components/features/BlueskyIcon.tsx
//
// Bluesky logo rendered from /public/image/bluesky.webp.
// Accepts a className like the other social icons, so it can be dropped
// straight into the existing `platformMeta` maps.
type BlueskyIconProps = {
  className?: string;
};

export function BlueskyIcon({ className }: BlueskyIconProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/image/bluesky.webp"
      alt="Bluesky"
      draggable={false}
      className={`object-contain ${className ?? ''}`}
    />
  );
}