'use client';

import { useEffect, useRef, useState } from 'react';

// Collapses 3+ blank lines and trims leading/trailing whitespace
function normalizeContent(content: string) {
  return content.replace(/\r\n/g, '\n').trim().replace(/\n{3,}/g, '\n\n');
}

// Highlights #hashtags inline
function renderInline(text: string) {
  return text.split(/(#[\p{L}\p{N}_]+)/gu).map((part, i) =>
    /^#[\p{L}\p{N}_]+$/u.test(part) ? (
      <span key={i} className="text-primary font-medium">
        {part}
      </span>
    ) : (
      part
    )
  );
}

export function PostContent({
  content,
  className = '',
  clampLines = 4,
}: {
  content: string;
  className?: string;
  /** Lines to clamp to before showing "Show more". Pass 0 to disable clamping. */
  clampLines?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);
  const normalized = normalizeContent(content ?? '');
  const clamped = clampLines > 0 && !expanded;

  // Button tabhi dikhe jab text sach mein cut ho raha ho (screen width ke hisaab se)
  useEffect(() => {
    const el = ref.current;
    if (!el || !clamped) return;
    const check = () => setOverflowing(el.scrollHeight > el.clientHeight + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [normalized, clamped]);

  return (
    <div className={className}>
      <p
        ref={ref}
        className="whitespace-pre-wrap break-words leading-normal"
        style={
          clamped
            ? { display: '-webkit-box', WebkitLineClamp: clampLines, WebkitBoxOrient: 'vertical', overflow: 'hidden' }
            : undefined
        }
      >
        {renderInline(normalized)}
      </p>
      {clampLines > 0 && overflowing && (
        <button
          type="button"
          onClick={(e) => {
            // card Link ke andar ho to page navigate na ho
            e.preventDefault();
            e.stopPropagation();
            setExpanded((v) => !v);
          }}
          className="mt-1.5 text-xs font-medium text-primary hover:underline"
        >
          {expanded ? 'Show less' : 'Show more'}
        </button>
      )}
    </div>
  );
}