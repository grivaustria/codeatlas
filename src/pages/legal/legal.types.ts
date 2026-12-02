import type { ReactNode } from 'react';

/** URL segment of each legal document (`/legal/<slug>`). */
export const LEGAL_SLUGS = [
  'terms',
  'privacy',
  'code-usage',
  'copyright',
  'acceptable-use',
] as const;

export type LegalSlug = (typeof LEGAL_SLUGS)[number];

export const isLegalSlug = (value: unknown): value is LegalSlug =>
  typeof value === 'string' && (LEGAL_SLUGS as readonly string[]).includes(value);

export type LegalSection = {
  /** Anchor id, unique within the document. */
  id: string;
  heading: string;
  body: ReactNode;
};

export type LegalDocument = {
  slug: LegalSlug;
  title: string;
  /** One sentence for the index and the footer's title attribute. */
  summary: string;
  version: string;
  /** ISO date (YYYY-MM-DD) of the last change to the text. */
  lastUpdated: string;
  /** ISO date the version takes effect; null while it is a draft awaiting legal review. */
  effectiveDate: string | null;
  sections: LegalSection[];
};
