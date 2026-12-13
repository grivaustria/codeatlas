import { Link } from '@tanstack/react-router';
import { Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { VersionDoc } from '@/api/versions';
import { MarkdownView } from '@/components/shared/markdown-view';
import { EmptyState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';
import { docSectionLabel } from '@/constants/doc-sections';
import { cn } from '@/utils/cn';

const anchor = (section: string) => `doc-${section}`;

const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The section nearest the top of the viewport, as the reader scrolls (no-op where unsupported). */
const useSectionInView = (sections: string[]) => {
  const [active, setActive] = useState(sections[0]);
  const key = sections.join('|');
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const id = e.target.id.replace(/^doc-/, '');
          if (e.isIntersecting) visible.add(id);
          else visible.delete(id);
        });
        const first = key.split('|').find((id) => visible.has(id));
        if (first) setActive(first);
      },
      // A section counts once its top passes the upper third of the screen.
      { rootMargin: '-80px 0px -65% 0px' }
    );
    key.split('|').forEach((id) => {
      const el = document.getElementById(anchor(id));
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [key]);
  return [active, setActive] as const;
};

/**
 * Every documentation section in order, rendered as sanitized Markdown (FR-DOC-01/02). One Edit button opens
 * the Markdown editor; "On this page" (sticky, highlights the section in view) or, on small screens, a
 * "Jump to section" select moves between sections.
 */
export const AssetDocs = ({
  docs,
  slug,
  editable,
}: {
  docs: VersionDoc[];
  slug: string;
  /** Owner: show the Edit button (Markdown editor with live preview). */
  editable: boolean;
}) => {
  const sections = docs.map((d) => d.section);
  const [active, setActive] = useSectionInView(sections);

  const editButton = (section: string, label: string) =>
    editable ? (
      <Button variant="outline" size="sm" asChild>
        <Link to="/assets/$slug/content" params={{ slug }} search={{ part: 'docs', section }}>
          <Pencil aria-hidden /> {label}
        </Link>
      </Button>
    ) : null;

  if (docs.length === 0)
    return (
      <EmptyState title="No documentation yet">
        {editButton('overview', 'Write the documentation')}
      </EmptyState>
    );

  const jump = (section: string) => {
    setActive(section);
    document
      .getElementById(anchor(section))
      ?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {docs.length > 1 ? (
          <label className="text-muted-foreground flex items-center gap-2 text-sm lg:hidden">
            Jump to section
            <select
              className="border-input bg-background text-foreground h-8 rounded-md border px-2"
              value={active}
              onChange={(e) => jump(e.target.value)}
            >
              {docs.map((d) => (
                <option key={d.section} value={d.section}>
                  {docSectionLabel(d.section)}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span />
        )}
        <div className="ml-auto">{editButton(active ?? docs[0].section, 'Edit')}</div>
      </div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="flex min-w-0 flex-col gap-8">
          {docs.map((d) => (
            <section
              key={d.section}
              id={anchor(d.section)}
              aria-labelledby={`doc-h-${d.section}`}
              className="scroll-mt-20"
            >
              <h2 id={`doc-h-${d.section}`} className="mb-2 border-b pb-1 text-lg font-semibold">
                {docSectionLabel(d.section)}
              </h2>
              <MarkdownView markdown={d.markdown} />
            </section>
          ))}
        </div>
        {docs.length > 1 ? (
          <nav aria-label="On this page" className="hidden lg:block">
            <div className="sticky top-20 flex flex-col gap-1">
              <p className="text-muted-foreground mb-1 text-xs font-semibold tracking-wide uppercase">
                On this page
              </p>
              {docs.map((d) => (
                <a
                  key={d.section}
                  href={`#${anchor(d.section)}`}
                  aria-current={active === d.section ? 'location' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    jump(d.section);
                  }}
                  className={cn(
                    'focus-visible:ring-ring/50 border-l-2 py-1 pl-3 text-sm outline-none focus-visible:ring-[3px]',
                    active === d.section
                      ? 'border-primary text-foreground font-medium'
                      : 'text-muted-foreground hover:text-foreground border-transparent'
                  )}
                >
                  {docSectionLabel(d.section)}
                </a>
              ))}
            </div>
          </nav>
        ) : null}
      </div>
    </div>
  );
};
