import type { PagedParams } from '../api-types';

export type Visibility = 'Private' | 'Public';

export type CodeName = { code: string; name: string };

export type TagRef = { slug: string; name: string };

export type Asset = {
  uid: string;
  slug: string;
  name: string;
  summary: string;
  visibility: Visibility;
  type: CodeName;
  category: { uid: string; name: string } | null;
  technology: CodeName | null;
  createdAt: string;
  updatedAt: string | null;
  isActive: boolean;
  tags: TagRef[];
  /** Null only for assets registered before versions existed. */
  currentVersion: string | null;
  viewCount: number;
  /** Always false for visitors. */
  isFavorite: boolean;
  /** The licence the owner chose; null = not confirmed yet (all rights reserved). Required for Public. */
  license: AssetLicense | null;
  copyrightHolder: string | null;
  copyrightYear: number | null;
};

export type AssetLicense = {
  code: string;
  spdxId: string | null;
  name: string;
  summary: string;
  requirements: string;
  fullTextUrl: string | null;
};

export type AssetInput = {
  name: string;
  summary: string;
  typeCode: string;
  categoryUid?: string | null;
  technologyCode?: string | null;
  visibility: Visibility;
  /** Required (with holder and year) when visibility is Public. */
  licenseCode?: string | null;
  copyrightHolder?: string | null;
  copyrightYear?: number | null;
};

export type AssetListParams = PagedParams & {
  type?: string;
  category?: string;
  technology?: string;
  visibility?: Visibility;
  /** Comma-separated tag slugs; every one must match. */
  tag?: string;
  hasDocs?: boolean;
};
