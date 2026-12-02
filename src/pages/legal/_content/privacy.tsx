import type { LegalDocument } from '../legal.types';
import { ContactLink } from './contact-link';
import { OPERATOR } from './operator';

// Reviewer notes: written with reference to the Data Privacy Act of 2012 (RA 10173), its IRR and NPC
// issuances, named at statute level only. Each control carries a status comment: implemented (with
// its path) or documented only (to be built before effectiveDate is set). Keep in sync with the
// personal data inventory in docs/ai/registers.md (PD-01, PD-02).

export const privacyNotice: LegalDocument = {
  slug: 'privacy',
  title: 'Privacy Notice',
  summary: 'What personal information CodeAtlas processes, why, for how long, and your rights.',
  version: '0.1 (draft)',
  lastUpdated: '2026-12-02',
  effectiveDate: null,
  sections: [
    {
      id: 'who',
      heading: 'Who is responsible',
      body: (
        <>
          <p>
            CodeAtlas is operated by {OPERATOR.name}, an individual based in {OPERATOR.country}, who
            is the personal information controller for the processing described here. For any
            privacy question or request, write to <ContactLink subject="CodeAtlas privacy" />.
          </p>
          {/* [CONFIRM: legal] whether a DPO designation or NPC registration applies to this processing. */}
          <p>
            This notice is written with reference to the Data Privacy Act of 2012 (Republic Act No.
            10173), its implementing rules and the issuances of the National Privacy Commission.
          </p>
        </>
      ),
    },
    {
      id: 'visitors',
      heading: 'If you are a visitor',
      body: (
        <>
          <p>CodeAtlas doesn&apos;t ask visitors for any personal information:</p>
          {/* status: implemented — no visitor accounts, forms, cookies or analytics (searched src/ and backend/src/, plan legal-program.md §1) */}
          <ul>
            <li>There are no visitor accounts, sign-up, comments or contact forms.</li>
            <li>There are no cookies, analytics, advertising or tracking scripts.</li>
            <li>
              CodeAtlas itself stores only your display preferences (theme and sidebar state) in
              your browser&apos;s local storage, on your device. They never leave your browser.
            </li>
            <li>
              Previews are loaded from the CodeSandbox bundler service (below), which may store its
              own data in your browser under its own address.
              {/* [CONFIRM: legal] what the hosted Sandpack bundler stores (it ships service workers) and whether that needs consent; not verified (Stage 4 legal review, 2026-12-02). */}
            </li>
          </ul>
          <p>Some technical information is still processed when you visit:</p>
          <ul>
            <li>
              <strong>Your IP address</strong> is used briefly, in memory, to limit how often a page
              view or sign-in can be counted or attempted, and may appear in the hosting
              provider&apos;s access logs.
            </li>
            <li>
              <strong>Previews:</strong> when you open a preview, your browser loads it from the
              CodeSandbox bundler service, which receives your IP address and the code being
              previewed (section 4).
            </li>
          </ul>
        </>
      ),
    },
    {
      id: 'owner',
      heading: 'The owner account',
      body: (
        <p>
          The only account is the operator&apos;s own. It holds a user name, an email address, a
          password stored only as a salted hash, the last sign-in time, and hashed session tokens.
          Changes made while signed in are recorded in an audit log with the time, the IP address
          and the device name of the change. While the owner is signed in, the browser keeps a
          session token in its session storage; it is cleared when the tab closes or the owner signs
          out.
          {/* status: implemented — session token: src/stores/auth-store.ts (sessionStorage). backend/src/CodeAtlas.Domain/Users/AppUser.cs; PasswordHasher in backend/src/CodeAtlas.Application/DependencyInjection.cs:31; token hash backend/src/CodeAtlas.Application/Features/Auth/AuthService.cs:147; audit columns backend/src/CodeAtlas.Api/Infrastructure/HttpRequestContext.cs:32 */}
        </p>
      ),
    },
    {
      id: 'sharing',
      heading: 'Who receives information',
      body: (
        <>
          <p>No personal information is sold or shared for advertising. It reaches only:</p>
          <ul>
            <li>
              <strong>CodeSandbox</strong>, which runs the preview bundler: your IP address and the
              previewed code, under its own privacy policy.
            </li>
            <li>
              <strong>The hosting provider</strong> that runs CodeAtlas: request data such as IP
              addresses, in its access logs.
              {/* [CONFIRM] provider and data location once hosting is chosen (Q-02). */}
            </li>
            <li>Authorities, only where the law requires it.</li>
          </ul>
          {/* [CONFIRM: legal] cross-border transfer and processor terms for CodeSandbox and the host. */}
        </>
      ),
    },
    {
      id: 'purposes',
      heading: 'Why it is processed',
      body: (
        <ul>
          <li>To run CodeAtlas and show you its pages and previews.</li>
          <li>To keep it secure: rate limiting, preventing abuse and investigating incidents.</li>
          <li>To let the owner sign in and keep a record of changes.</li>
          {/* [CONFIRM: legal] the lawful criteria under RA 10173 for each purpose (legitimate interests assumed). */}
        </ul>
      ),
    },
    {
      id: 'retention',
      heading: 'How long it is kept',
      body: (
        <>
          {/* status: implemented — backend/src/CodeAtlas.Infrastructure/Retention/RetentionService.cs (daily, RetentionHostedService; Retention:Days = 30): clears audit IP/device after 30 days, deletes logs.AuditLog rows and refresh tokens expired over 30 days; tests RetentionTests. Not covered: the host's own console/access logs (set their retention at deploy, Q-02). */}
          <p>
            The audit log, and the IP address and device name recorded with each change, are kept
            for no longer than one month. The owner account is kept while CodeAtlas runs. Rate-limit
            counters live in memory only and expire within minutes.
          </p>
          <p>
            The hosting provider&apos;s own server and access logs are not yet covered by this
            limit: they will be set to one month when the hosting provider is chosen, and this
            section will name the provider and its setting.
          </p>
          {/* status: documented only — host log retention is set at deploy (Q-02). [CONFIRM: legal] wording once the host is chosen. */}
        </>
      ),
    },
    {
      id: 'rights',
      heading: 'Your rights',
      body: (
        <>
          {/* [CONFIRM: legal] exact list of rights and their conditions under RA 10173. */}
          <p>
            Under the Data Privacy Act you have rights as a data subject, including the right to be
            informed, to object, to access, to have inaccurate data corrected, to have data erased
            or blocked, to data portability, and to be indemnified for damages. To use them, write
            to <ContactLink subject="CodeAtlas privacy request" />. I may need to confirm your
            identity before acting on a request.
          </p>
          <p>
            You may also file a complaint with the National Privacy Commission (privacy.gov.ph).
          </p>
        </>
      ),
    },
    {
      id: 'security',
      heading: 'How it is protected',
      body: (
        <ul>
          {/* status: implemented — HSTS backend/src/CodeAtlas.Api/Program.cs:59 (outside development); TLS depends on hosting (Q-02). */}
          <li>Encrypted connections (HTTPS) in production.</li>
          {/* status: implemented — see "The owner account" section. */}
          <li>Passwords and session tokens stored only as hashes.</li>
          {/* status: implemented — rate limits backend/src/CodeAtlas.Api/Extensions/AuthExtensions.cs:56-60. */}
          <li>Rate limits on sign-in and other sensitive actions.</li>
          {/* status: implemented — docs/architecture/security.md §1 (separate-origin preview; worker containers). */}
          <li>
            Code shown on the site is treated as untrusted: previews run on a separate origin and
            are never given your session.
          </li>
        </ul>
      ),
    },
    {
      id: 'breaches',
      heading: 'If something goes wrong',
      body: (
        <>
          {/* [CONFIRM: legal] breach notification thresholds and period (NPC breach-management rules); status: documented only — written plan docs/ai/legal-procedures.md §4, not yet exercised. */}
          <p>
            If a personal data breach is likely to put you at real risk of serious harm, I will
            notify the National Privacy Commission and the people affected within the period and in
            the manner the Data Privacy Act and the Commission&apos;s rules require.
          </p>
        </>
      ),
    },
    {
      id: 'children',
      heading: 'Children',
      body: (
        <p>
          CodeAtlas is not directed at children and collects no personal information from visitors
          of any age beyond what is described above.
        </p>
      ),
    },
    {
      id: 'changes',
      heading: 'Changes to this notice',
      body: (
        <p>
          I will update this notice when the processing changes. The version and dates at the top of
          this page show when it last changed.
        </p>
      ),
    },
  ],
};
