import { Link } from '@tanstack/react-router';
import type { LegalDocument } from '../legal.types';
import { ContactLink } from './contact-link';
import { OPERATOR } from './operator';

// Reviewer notes: [CONFIRM: legal] marks provisions a qualified Philippine lawyer must settle before
// effectiveDate is set (docs/ai/plans/legal-program.md §6).

export const termsOfUse: LegalDocument = {
  slug: 'terms',
  title: 'Terms of Use',
  summary: 'The rules for using CodeAtlas and what you may do with what you see here.',
  version: '0.1 (draft)',
  lastUpdated: '2026-12-02',
  effectiveDate: null,
  sections: [
    {
      id: 'about',
      heading: 'About CodeAtlas',
      body: (
        <>
          <p>
            CodeAtlas is a personal, non-commercial library of reusable components, helper
            functions, hooks, code snippets and documentation, with a code editor and live previews.
            It is operated by {OPERATOR.name}, an individual based in {OPERATOR.country}{' '}
            (&quot;I&quot;, &quot;me&quot;). Contact: <ContactLink subject="CodeAtlas terms" />.
          </p>
          <p>
            By using CodeAtlas you agree to these terms. If you don&apos;t agree, please don&apos;t
            use it.
          </p>
        </>
      ),
    },
    {
      id: 'using',
      heading: 'Using the site',
      body: (
        <>
          <p>
            Anyone may read the assets marked Public. There are no visitor accounts and no way to
            submit content: only the owner signs in and publishes. You must follow the{' '}
            <Link to="/legal/$doc" params={{ doc: 'acceptable-use' }}>
              Acceptable Use Policy
            </Link>
            , which is part of these terms.
          </p>
        </>
      ),
    },
    {
      id: 'ownership',
      heading: 'Ownership and what you may do with the code',
      body: (
        <>
          <p>
            Everything on CodeAtlas (code, documentation, text and design) belongs to me unless it
            says otherwise, and is protected by copyright. Unless an asset shows a different
            licence, it is <strong>all rights reserved</strong>: you may view it on this site, but
            you may not copy, modify, publish or redistribute it without my written permission,
            except as the law allows.
          </p>
          <p>
            Where an asset shows its own licence, that licence governs your use of that asset. See
            the{' '}
            <Link to="/legal/$doc" params={{ doc: 'copyright' }}>
              Copyright and Licensing Policy
            </Link>{' '}
            and the{' '}
            <Link to="/legal/$doc" params={{ doc: 'code-usage' }}>
              Code Usage Disclaimer
            </Link>
            .
          </p>
        </>
      ),
    },
    {
      id: 'previews',
      heading: 'Previews and the editor',
      body: (
        <p>
          Previews run in an isolated frame provided by a third-party bundler service (CodeSandbox),
          on a separate web origin from CodeAtlas. Running code on the server is limited to the
          owner. Don&apos;t try to break out of the preview, overload it or use it to reach other
          systems.
        </p>
      ),
    },
    {
      id: 'third-parties',
      heading: 'Third-party services and dependencies',
      body: (
        <p>
          CodeAtlas relies on third-party services (the preview bundler and hosting) and its assets
          may depend on third-party packages. Those services and packages have their own terms and
          licences, which apply to them. I am not responsible for third-party services or packages.
        </p>
      ),
    },
    {
      id: 'liability',
      heading: 'No warranty and limitation of liability',
      body: (
        <>
          {/* [CONFIRM: legal] enforceability and wording under Philippine law, incl. the Civil Code. */}
          <p>
            To the extent permitted by applicable law, CodeAtlas and everything on it are provided
            &quot;as is&quot; and &quot;as available&quot;, without warranties of any kind, and I am
            not liable for any loss or damage arising from your use of it.
          </p>
          <p>
            Nothing in these terms limits or excludes any liability that cannot be limited or
            excluded under applicable law, or any rights you have that cannot be waived.
          </p>
        </>
      ),
    },
    {
      id: 'availability',
      heading: 'Availability and changes to the site',
      body: (
        <p>
          CodeAtlas is a personal project. I may change, pause or remove any part of it, or make
          assets private, at any time and without notice.
        </p>
      ),
    },
    {
      id: 'law',
      heading: 'Governing law and disputes',
      body: (
        <>
          {/* [CONFIRM: legal] governing law, venue and dispute resolution (D-55). */}
          <p>
            These terms are governed by {OPERATOR.governingLaw}. If you have a concern, please
            contact me first at <ContactLink subject="CodeAtlas dispute" /> so we can try to resolve
            it informally.
          </p>
        </>
      ),
    },
    {
      id: 'changes',
      heading: 'Changes to these terms',
      body: (
        <p>
          I may update these terms. The version and dates at the top of this page show when they
          last changed. Changes apply from their effective date.
        </p>
      ),
    },
    {
      id: 'contact',
      heading: 'Contact',
      body: (
        <p>
          {OPERATOR.name}, <ContactLink subject="CodeAtlas" />.
        </p>
      ),
    },
  ],
};
