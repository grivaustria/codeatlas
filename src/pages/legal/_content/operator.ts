/**
 * Who operates CodeAtlas, as named in the legal documents (decision D-55). Change it here only;
 * every document reads it from this one place.
 */
export const OPERATOR = {
  name: 'Gabriel Austria',
  /** Contact for privacy, copyright, abuse and security reports. */
  email: 'grivaustria@gmail.com',
  country: 'the Philippines',
  /** Governing law of the terms: assumed, pending legal review (D-55). */
  governingLaw: 'the laws of the Republic of the Philippines',
} as const;

/** Year shown in the site-wide copyright notice. */
export const COPYRIGHT_YEAR = 2026;

/**
 * Licences and notices of the third-party software in the front-end bundle: `public/third-party-notices.txt`,
 * generated on every build and dev start (`npm run notices`), served from the site root.
 */
export const THIRD_PARTY_NOTICES_URL = '/third-party-notices.txt';
