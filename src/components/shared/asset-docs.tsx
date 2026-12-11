import { Link } from '@tanstack/react-router';
import type { VersionDoc } from '@/api/versions';
import { MarkdownView } from '@/components/shared/markdown-view';
import { EmptyState } from '@/components/shared/state-views';
import { docSectionLabel } from '@/constants/doc-sections';

/** Every documentation section in order, rendered as sanitized Markdown (FR-DOC-01/02). */
export const AssetDocs = ({
  docs,
  slug,
  editable,
}: {
  docs: VersionDoc[];
  slug: string;
  /** Owner: show links into the Markdown editor (with live preview). */
  editable: boolean;
}) => {
  const edit = (section: string, label: string) =>
    editable ? (
      <Link
        to="/assets/$slug/content"
        params={{ slug }}
        search={{ part: 'docs', section }}
        className="text-primary text-sm hover:underline"
      >
        {label}
      </Link>
    ) : null;
  if (docs.length === 0)
    return (
      <EmptyState title="No documentation yet">
        {edit('overview', 'Write the documentation')}
      </EmptyState>
    );
  return (
    <div className="flex flex-col gap-6">
      {edit(docs[0].section, 'Edit documentation')}
      <nav aria-label="Sections" className="flex flex-wrap gap-2 text-sm">
        {docs.map((d) => (
          <a key={d.section} href={`#doc-${d.section}`} className="text-primary hover:underline">
            {docSectionLabel(d.section)}
          </a>
        ))}
      </nav>
      {docs.map((d) => (
        <section key={d.section} id={`doc-${d.section}`} aria-labelledby={`doc-h-${d.section}`}>
          <h2
            id={`doc-h-${d.section}`}
            className="text-muted-foreground mb-1 text-xs font-semibold tracking-wide uppercase"
          >
            {docSectionLabel(d.section)}
          </h2>
          <MarkdownView markdown={d.markdown} />
          {edit(d.section, `Edit ${docSectionLabel(d.section).toLowerCase()}`)}
        </section>
      ))}
    </div>
  );
};
