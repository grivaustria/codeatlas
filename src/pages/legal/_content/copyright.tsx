import type { LegalDocument } from '../legal.types';
import { ContactLink } from './contact-link';
import { COPYRIGHT_YEAR, OPERATOR, THIRD_PARTY_NOTICES_URL } from './operator';

// Reviewer notes: complaints are handled by email and a written procedure; the restriction tools are
// the existing Private/archive actions and the audit log is the trail (D-56). No form or queue.

export const copyrightPolicy: LegalDocument = {
  slug: 'copyright',
  title: 'Copyright and Licensing Policy',
  summary: 'Who owns what on CodeAtlas, how assets are licensed, and how to report infringement.',
  version: '0.1 (draft)',
  lastUpdated: '2026-12-02',
  effectiveDate: null,
  sections: [
    {
      id: 'ownership',
      heading: 'Ownership',
      body: (
        <p>
          CodeAtlas and its content are © {COPYRIGHT_YEAR} {OPERATOR.name} and protected by
          copyright, including under the Intellectual Property Code of the Philippines (Republic Act
          No. 8293). The software CodeAtlas is built with is used under its authors&apos; licences.
        </p>
      ),
    },
    {
      id: 'licences',
      heading: 'Licences',
      body: (
        <>
          <p>
            By default every asset is <strong>all rights reserved</strong>: you may view it on
            CodeAtlas, but not copy, modify, publish or redistribute it without my written
            permission, except as the law allows.
          </p>
          {/* status: implemented — per-asset licences (legal Phase 3a): AssetService.ApplyLicenseAsync gate, license-panel.tsx; LICENSE in downloads (Phase 3b, LicenseTexts.cs). Unlicensed assets show "all rights reserved". */}
          <p>
            An asset may show a different licence (for example MIT or Apache License 2.0). If it
            does, that licence applies to that asset, and you must follow its conditions, such as
            keeping the copyright and licence notice.
          </p>
        </>
      ),
    },
    {
      id: 'attribution',
      heading: 'Attribution and third-party code',
      body: (
        <>
          <p>
            Assets are written for CodeAtlas. Where an asset relies on third-party packages, those
            packages remain under their own licences and their notices are kept. If you believe an
            asset contains your work without the credit or licence it needs, report it as described
            below.
          </p>
          {/* status: implemented — public/third-party-notices.txt generated on every build (npm run notices, scripts/check-licenses.mjs; overrides in scripts/notices/). */}
          <p>
            CodeAtlas itself is built with open-source software. Its licences and copyright notices
            are listed in the <a href={THIRD_PARTY_NOTICES_URL}>third-party notices</a>.
          </p>
        </>
      ),
    },
    {
      id: 'report',
      heading: 'Reporting infringement',
      body: (
        <>
          <p>
            If you believe something on CodeAtlas infringes your copyright, email{' '}
            <ContactLink subject="CodeAtlas copyright report" /> with:
          </p>
          <ul>
            <li>the page address (URL) of the asset;</li>
            <li>the work you say is infringed, and where it can be found;</li>
            <li>why you believe it infringes;</li>
            <li>your name, contact details and relationship to the rights holder;</li>
            <li>
              a statement that you believe in good faith the use is not authorised, and that your
              report is accurate.
            </li>
          </ul>
          {/* [CONFIRM: legal] any additional formal requirements; whether RA 11967 applies (assumed not: non-commercial, no transactions). */}
        </>
      ),
    },
    {
      id: 'review',
      heading: 'How reports are handled',
      body: (
        <ul>
          <li>I acknowledge each report and review it personally.</li>
          <li>
            Nothing is removed automatically on an unverified report. While a substantiated report
            is under review, I may make the asset private.
          </li>
          <li>
            I then decide whether to keep, change, restrict or remove the asset, and tell you the
            outcome.
          </li>
          <li>Every change to an asset is recorded in the site&apos;s audit log.</li>
          {/* status: implemented — Private visibility and archiving exist; audit log in logs.AuditLog (kept 30 days, D-55). Procedure: documented only, docs/ai/legal-procedures.md §1. */}
        </ul>
      ),
    },
  ],
};
