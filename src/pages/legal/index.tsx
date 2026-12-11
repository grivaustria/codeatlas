import { Link } from '@tanstack/react-router';
import { LegalDocumentLayout } from './_components/legal-document-layout';
import { LEGAL_DOCUMENTS, legalDocument } from './_content/legal-documents';
import type { LegalSlug } from './legal.types';

/** `/legal`: every legal document with a one-line summary. Public. */
export const LegalIndexPage = () => {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <h1 className="text-2xl font-semibold">Legal</h1>
      <p className="text-muted-foreground text-sm">
        The terms and policies that apply to CodeAtlas. They are drafts awaiting legal review.
      </p>
      <ul className="flex flex-col divide-y rounded-lg border">
        {LEGAL_DOCUMENTS.map((d) => (
          <li key={d.slug} className="px-4 py-3">
            <Link
              to="/legal/$doc"
              params={{ doc: d.slug }}
              className="focus-visible:ring-ring/50 rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-[3px]"
            >
              {d.title}
            </Link>
            <p className="text-muted-foreground mt-1 text-sm">{d.summary}</p>
          </li>
        ))}
      </ul>
    </div>
  );
};

/** `/legal/<slug>`: one legal document. The router only passes known slugs. Public. */
export const LegalDocumentPage = ({ slug }: { slug: LegalSlug }) => {
  return <LegalDocumentLayout document={legalDocument(slug)} />;
};
