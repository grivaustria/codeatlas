import { Link } from '@tanstack/react-router';
import { LEGAL_DOCUMENTS } from '@/pages/legal/_content/legal-documents';
import { COPYRIGHT_YEAR, OPERATOR, THIRD_PARTY_NOTICES_URL } from '@/pages/legal/_content/operator';

/** Site-wide footer: the copyright notice and the Legal links (legal-program Phase 2). */
export function SiteFooter() {
  return (
    <footer className="text-muted-foreground flex flex-col gap-2 border-t px-6 py-4 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p>
        © {COPYRIGHT_YEAR} {OPERATOR.name}. All rights reserved.
      </p>
      <nav aria-label="Legal">
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          <li>
            <Link to="/legal" className="hover:text-foreground underline-offset-4 hover:underline">
              Legal
            </Link>
          </li>
          {LEGAL_DOCUMENTS.map((d) => (
            <li key={d.slug}>
              <Link
                to="/legal/$doc"
                params={{ doc: d.slug }}
                className="hover:text-foreground underline-offset-4 hover:underline"
              >
                {d.title}
              </Link>
            </li>
          ))}
          <li>
            {/* A static file generated on every build (npm run notices), not a route. */}
            <a
              href={THIRD_PARTY_NOTICES_URL}
              className="hover:text-foreground underline-offset-4 hover:underline"
            >
              Third-party notices
            </a>
          </li>
        </ul>
      </nav>
    </footer>
  );
}
