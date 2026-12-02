import { Link } from '@tanstack/react-router';
import type { LegalDocument } from '../legal.types';
import { ContactLink } from './contact-link';

export const acceptableUsePolicy: LegalDocument = {
  slug: 'acceptable-use',
  title: 'Acceptable Use Policy',
  summary: 'What you must not do on CodeAtlas, and how to report problems.',
  version: '0.1 (draft)',
  lastUpdated: '2026-12-02',
  effectiveDate: null,
  sections: [
    {
      id: 'scope',
      heading: 'Scope',
      body: (
        <p>
          This policy is part of the{' '}
          <Link to="/legal/$doc" params={{ doc: 'terms' }}>
            Terms of Use
          </Link>{' '}
          and applies to everything you do on CodeAtlas, including previews.
        </p>
      ),
    },
    {
      id: 'prohibited',
      heading: 'You must not',
      body: (
        <ul>
          <li>
            Attempt unauthorised access: sign in as the owner, bypass access controls, or probe,
            scan or test CodeAtlas for vulnerabilities without permission.
          </li>
          <li>
            Abuse previews or the editor: escape or attack the preview sandbox, use it to reach
            other systems, mine cryptocurrency or generate excessive load.
          </li>
          <li>
            Attack the infrastructure: overload, disrupt or interfere with CodeAtlas or the services
            it runs on.
          </li>
          <li>Use CodeAtlas to distribute malware or harmful links.</li>
          <li>
            Scrape, mirror or redistribute content without permission: automated bulk copying of
            assets or documentation, or republishing all-rights-reserved content.
          </li>
          <li>Use CodeAtlas in a way that breaks the law or anyone else&apos;s rights.</li>
        </ul>
      ),
    },
    {
      id: 'consequences',
      heading: 'What may happen',
      body: (
        <p>
          I may block access from addresses involved in a breach of this policy, and report illegal
          activity to the authorities where the law requires it.
        </p>
      ),
    },
    {
      id: 'reporting',
      heading: 'Reporting problems and vulnerabilities',
      body: (
        <p>
          Report abuse or a security vulnerability to <ContactLink subject="CodeAtlas security" />.
          Please give me a reasonable time to fix a vulnerability before you disclose it. Copyright
          reports follow the{' '}
          <Link to="/legal/$doc" params={{ doc: 'copyright' }}>
            Copyright and Licensing Policy
          </Link>
          .
        </p>
      ),
    },
  ],
};
