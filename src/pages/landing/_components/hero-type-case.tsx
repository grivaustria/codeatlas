import { Link } from '@tanstack/react-router';
import { useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

type Compartment = {
  label: string;
  sub: string;
  /** Width share inside its row, from the logo's own grid lines. */
  grow: number;
  /** A route (`/library/hooks`) or an anchor on this page (`#preview`). */
  to: string;
  /** The logo's amber sort sits in this compartment. */
  sort?: boolean;
};

// The mark's three rows, left to right, with the compartment widths of `BrandMark`'s drawing.
const ROWS: Compartment[][] = [
  [
    { label: 'Components', sub: 'Library', grow: 18, to: '/library/components' },
    { label: 'Utilities', sub: 'Library', grow: 15, to: '/library/utilities' },
    { label: 'Custom Hooks', sub: 'Library', grow: 15, to: '/library/hooks' },
  ],
  [
    { label: 'Snippets', sub: 'Library', grow: 12, to: '/library/snippets' },
    { label: 'Docs', sub: '11 sections', grow: 10, to: '/documentation' },
    { label: 'Live preview', sub: 'Sandboxed', grow: 17, to: '#preview', sort: true },
    { label: 'Versions', sub: 'Semver', grow: 9, to: '#versions' },
  ],
  [
    { label: 'Editor', sub: 'In the browser', grow: 26, to: '#preview' },
    { label: 'Props playground', sub: '8 control kinds', grow: 22, to: '#preview' },
  ],
];

const SORT_HEIGHT = 26;
/** Pointer lean, in degrees either way. */
const MAX_LEAN = 5;

const tileClass =
  'landing-tile bg-card text-foreground hover:border-primary focus-visible:ring-ring/50 active:bg-primary active:text-primary-foreground flex min-w-0 flex-col items-start justify-between gap-1 rounded-lg border p-2 text-left outline-none focus-visible:border-primary focus-visible:ring-[3px]';

const TileLink = ({
  to,
  className,
  style,
  children,
}: {
  to: string;
  className: string;
  style: CSSProperties;
  children: ReactNode;
}) => {
  if (to.startsWith('#')) {
    return (
      <a href={to} className={className} style={style}>
        {children}
      </a>
    );
  }
  return (
    <Link to={to} className={className} style={style}>
      {children}
    </Link>
  );
};

/**
 * The CodeAtlas mark as the hero: a printer's type case whose compartments open the parts of the product.
 * It tips into 3D once on load, then leans towards the pointer (CSS in `src/index.css`, `.landing-*`).
 */
export const HeroTypeCase = () => {
  const [lean, setLean] = useState({ x: 0, y: 0 });

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    setLean({ x: Math.round(-y * MAX_LEAN * 20) / 10, y: Math.round(x * MAX_LEAN * 20) / 10 });
  };

  let index = 0;
  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className="grid h-[440px] w-full place-items-center [perspective:1200px]"
        onPointerMove={onPointerMove}
        onPointerLeave={() => setLean({ x: 0, y: 0 })}
      >
        <div className="landing-case">
          <div
            className="landing-lean"
            style={{ transform: `rotateX(${lean.x}deg) rotateY(${lean.y}deg)` }}
          >
            <nav
              aria-label="Parts of CodeAtlas"
              className="bg-card border-foreground flex aspect-square w-[min(400px,62vw)] flex-col gap-1.5 rounded-2xl border-[5px] p-1.5 [transform-style:preserve-3d]"
            >
              {ROWS.map((row, r) => (
                <div key={r} className="flex min-h-0 flex-1 gap-1.5 [transform-style:preserve-3d]">
                  {row.map((cell) => {
                    const i = index++;
                    const height = cell.sort ? SORT_HEIGHT : 6 + (i % 3) * 2;
                    const style = {
                      flexGrow: cell.grow,
                      flexBasis: 0,
                      animationDelay: `${800 + i * 40}ms`,
                      '--tile-z': `${height}px`,
                      '--tile-depth': `${Math.round(height * 0.45)}px`,
                    } as CSSProperties;
                    return (
                      <TileLink key={cell.label} to={cell.to} className={tileClass} style={style}>
                        <span className="flex w-full items-start justify-between gap-1">
                          <span className="text-xs leading-tight font-semibold [overflow-wrap:anywhere]">
                            {cell.label}
                          </span>
                          {cell.sort ? (
                            <span aria-hidden className="bg-brand size-4 shrink-0 rounded-sm" />
                          ) : null}
                        </span>
                        <span
                          className={cn(
                            'text-muted-foreground text-xs leading-tight [overflow-wrap:anywhere]',
                            cell.grow < 12 && 'sr-only sm:not-sr-only'
                          )}
                        >
                          {cell.sub}
                        </span>
                      </TileLink>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>
        </div>
      </div>
      <p className="text-muted-foreground text-center text-sm">
        Every compartment holds part of CodeAtlas. Pick one to open it.
      </p>
    </div>
  );
};
