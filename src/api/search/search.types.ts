import type { Asset } from '../assets/assets.types';

export type SearchMatch = 'name' | 'summary' | 'tag' | 'docs';

/** One Ctrl+K hit and where it matched first (FR-NAV-02). */
export type SearchHit = { asset: Asset; matchedIn: SearchMatch };
