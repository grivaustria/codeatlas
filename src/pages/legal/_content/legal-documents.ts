import type { LegalDocument, LegalSlug } from '../legal.types';
import { acceptableUsePolicy } from './acceptable-use';
import { codeUsageDisclaimer } from './code-usage';
import { copyrightPolicy } from './copyright';
import { privacyNotice } from './privacy';
import { termsOfUse } from './terms';

/** Every legal document, in the order the footer and the index list them. */
export const LEGAL_DOCUMENTS: readonly LegalDocument[] = [
  termsOfUse,
  privacyNotice,
  codeUsageDisclaimer,
  copyrightPolicy,
  acceptableUsePolicy,
];

export const legalDocument = (slug: LegalSlug): LegalDocument =>
  LEGAL_DOCUMENTS.find((d) => d.slug === slug) ?? termsOfUse;
