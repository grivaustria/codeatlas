import { cn } from '@/utils/cn';

type BrandMarkProps = {
  /** Rendered size in px (square). Below 40 px the mark simplifies so it stays legible. */
  size?: number;
  /** Accessible name; leave empty when the visible "CodeAtlas" text sits next to it. */
  label?: string;
  className?: string;
};

/**
 * The CodeAtlas mark: a printer's type case with one compartment holding the accent "sort" (the reusable piece
 * you pull out). Strokes follow the text colour, the sort uses the `brand` token, so it works in both themes.
 * Logo files for use outside the app: `public/brand/` (design guideline, Logo).
 */
export const BrandMark = ({ size = 24, label, className }: BrandMarkProps) => {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  const compact = size < 40;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={cn('shrink-0', className)}
      {...a11y}
    >
      {compact ? (
        <>
          <rect className="fill-brand" x="32" y="25" width="15" height="14" rx="1.5" />
          <rect x="8" y="8" width="48" height="48" rx="5" stroke="currentColor" strokeWidth="5.5" />
          <path d="M8 24H56M8 40H56M30 24V40" stroke="currentColor" strokeWidth="5" />
        </>
      ) : (
        <>
          <rect className="fill-brand" x="32.5" y="26.5" width="12" height="11" rx="1.5" />
          <rect x="8" y="8" width="48" height="48" rx="5" stroke="currentColor" strokeWidth="4" />
          <path
            d="M8 24H56M8 40H56M26 8V24M41 8V24M20 24V40M30 24V40M47 24V40M34 40V56"
            stroke="currentColor"
            strokeWidth="3"
          />
        </>
      )}
    </svg>
  );
};
