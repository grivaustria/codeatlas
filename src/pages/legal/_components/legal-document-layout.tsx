import { Link } from '@tanstack/react-router';
import { LEGAL_DOCUMENTS } from '../_content/legal-documents';
import type { LegalDocument } from '../legal.types';

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

/**
 * The one layout for every legal document: title, dates and version, the draft notice, a table of
 * contents, the sections, and links to the other documents. Semantic and readable at any width.
 */
export const LegalDocumentLayout = ({ document }: { document: LegalDocument }) => {
  const others = LEGAL_DOCUMENTS.filter((d) => d.slug !== document.slug);

  return (
    <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[minmax(0,1fr)_14rem]">
      <article aria-labelledby="legal-title" className="min-w-0">
        <header className="flex flex-col gap-2 border-b pb-4">
          <nav aria-label="Breadcrumb" className="text-muted-foreground text-sm">
            <Link
              to="/legal"
              className="hover:text-foreground focus-visible:ring-ring/50 rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px]"
            >
              Legal
            </Link>
          </nav>
          <h1 id="legal-title" className="text-2xl font-semibold">
            {document.title}
          </h1>
          <dl className="text-muted-foreground flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <div className="flex gap-1">
              <dt>Last updated:</dt>
              <dd>
                <time dateTime={document.lastUpdated}>{formatDate(document.lastUpdated)}</time>
              </dd>
            </div>
            <div className="flex gap-1">
              <dt>Effective:</dt>
              <dd>
                {document.effectiveDate ? (
                  <time dateTime={document.effectiveDate}>
                    {formatDate(document.effectiveDate)}
                  </time>
                ) : (
                  'not yet in effect (draft)'
                )}
              </dd>
            </div>
            <div className="flex gap-1">
              <dt>Version:</dt>
              <dd>{document.version}</dd>
            </div>
          </dl>
        </header>

        {document.effectiveDate ? null : (
          <p
            role="note"
            className="border-warning bg-warning/10 mt-4 rounded-md border px-4 py-3 text-sm"
          >
            <strong>Draft.</strong> This document is awaiting review by a qualified lawyer and is
            not yet in effect. It describes how CodeAtlas works today, in plain terms.
          </p>
        )}

        <nav aria-label="On this page" className="mt-6">
          <h2 className="text-muted-foreground text-sm font-medium">On this page</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
            {document.sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="focus-visible:ring-ring/50 rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px]"
                >
                  {section.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-8 flex flex-col gap-8">
          {document.sections.map((section, index) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-heading`}
              className="scroll-mt-6"
            >
              <h2 id={`${section.id}-heading`} className="text-lg font-semibold">
                {index + 1}. {section.heading}
              </h2>
              <div className="[&_a]:focus-visible:ring-ring/50 mt-2 flex max-w-prose flex-col gap-3 text-sm leading-relaxed wrap-anywhere [&_a]:rounded-sm [&_a]:underline [&_a]:underline-offset-4 [&_a]:outline-none [&_a]:focus-visible:ring-[3px] [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
                {section.body}
              </div>
            </section>
          ))}
        </div>
      </article>

      <aside aria-label="Other legal documents" className="lg:pt-10">
        <h2 className="text-muted-foreground text-sm font-medium">Other legal documents</h2>
        <ul className="mt-2 flex flex-col gap-1 text-sm">
          {others.map((d) => (
            <li key={d.slug}>
              <Link
                to="/legal/$doc"
                params={{ doc: d.slug }}
                className="focus-visible:ring-ring/50 rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px]"
              >
                {d.title}
              </Link>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
};
