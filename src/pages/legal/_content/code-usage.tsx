import { Link } from '@tanstack/react-router';
import type { LegalDocument } from '../legal.types';
import { ContactLink } from './contact-link';

export const codeUsageDisclaimer: LegalDocument = {
  slug: 'code-usage',
  title: 'Code Usage Disclaimer',
  summary: 'The code here is for learning and reference: review and test it before relying on it.',
  version: '0.1 (draft)',
  lastUpdated: '2026-12-02',
  effectiveDate: null,
  sections: [
    {
      id: 'purpose',
      heading: 'What the code is for',
      body: (
        <p>
          The components, helper functions, hooks, examples and documentation on CodeAtlas are
          published for development reference and education. They are examples and building blocks,
          not finished products.
        </p>
      ),
    },
    {
      id: 'permission',
      heading: 'You need permission to reuse it',
      body: (
        <p>
          Unless an asset shows a licence that allows it, the code is all rights reserved: reading
          it on this site is fine, but copying or reusing it needs my written permission. Ask at{' '}
          <ContactLink subject="CodeAtlas reuse permission" />. See the{' '}
          <Link to="/legal/$doc" params={{ doc: 'copyright' }}>
            Copyright and Licensing Policy
          </Link>
          .
        </p>
      ),
    },
    {
      id: 'review',
      heading: 'Review and test before you rely on it',
      body: (
        <ul>
          <li>
            Code here is{' '}
            <strong>not guaranteed to be correct, complete, secure or ready for production</strong>,
            or suitable for your purpose.
          </li>
          <li>
            Before using any of it (with permission or under its licence), review it and test it in
            your own environment against your own security, accessibility, performance, privacy and
            legal requirements.
          </li>
          <li>
            You are responsible for securing your own implementation: input validation,
            authentication, authorisation, secrets and keeping dependencies up to date.
          </li>
        </ul>
      ),
    },
    {
      id: 'dependencies',
      heading: 'Third-party packages',
      body: (
        <p>
          Many assets depend on third-party packages. Each package stays under its own licence,
          which you must follow separately. An asset&apos;s terms never change the terms of the
          packages it uses.
        </p>
      ),
    },
    {
      id: 'previews',
      heading: 'Previews',
      body: (
        <p>
          Previews run in an isolated frame on the CodeSandbox bundler&apos;s separate origin. They
          are for viewing only. Don&apos;t enter secrets, credentials or personal information into a
          preview.
        </p>
      ),
    },
    {
      id: 'liability',
      heading: 'Limitation of liability',
      body: (
        <>
          {/* [CONFIRM: legal] wording and enforceability under Philippine law. */}
          <p>
            To the extent permitted by applicable law, the code is provided &quot;as is&quot;,
            without warranties of any kind, and I am not liable for damage resulting from its use.
            This doesn&apos;t limit liability that the law doesn&apos;t allow to be limited. See the{' '}
            <Link to="/legal/$doc" params={{ doc: 'terms' }}>
              Terms of Use
            </Link>
            .
          </p>
        </>
      ),
    },
  ],
};
