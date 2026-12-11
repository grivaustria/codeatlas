import { Link } from '@tanstack/react-router';
import { LEGAL_DOCUMENTS } from '@/pages/legal/_content/legal-documents';
import { COPYRIGHT_YEAR, OPERATOR, THIRD_PARTY_NOTICES_URL } from '@/pages/legal/_content/operator';

/** Site-wide footer: the copyright notice and the Legal links (legal-program Phase 2). */
export const SiteFooter = () => {
  return (
    <footer className="text-muted-foreground flex flex-col gap-2 border-t px-6 py-4 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p>
        © {COPYRIGHT_YEAR} {OPERATOR.name}. All rights reserved.
      </p>
      <nav aria-label="Legal">
        <ul className="flex flex-wrap gap-x-4">
          <li>
            <Link
              to="/legal"
              className="hover:text-foreground focus-visible:ring-ring/50 inline-flex min-h-10 items-center rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px]"
            >
              Legal
            </Link>
          </li>
          {LEGAL_DOCUMENTS.map((d) => (
            <li key={d.slug}>
              <Link
                to="/legal/$doc"
                params={{ doc: d.slug }}
                className="hover:text-foreground focus-visible:ring-ring/50 inline-flex min-h-10 items-center rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px]"
              >
                {d.title}
              </Link>
            </li>
          ))}
          <li>
            {/* A static file generated on every build (npm run notices), not a route. */}
            <a
              href={THIRD_PARTY_NOTICES_URL}
              className="hover:text-foreground focus-visible:ring-ring/50 inline-flex min-h-10 items-center rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px]"
            >
              Third-party notices
            </a>
          </li>
        </ul>
      </nav>
    </footer>
  );
};
