import type { PagedParams } from '../api-types';

export type Visibility = 'Private' | 'Public';

export type CodeName = { code: string; name: string };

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
};

export type AssetInput = {
  name: string;
  summary: string;
  typeCode: string;
  categoryUid?: string | null;
  technologyCode?: string | null;
  visibility: Visibility;
};

export type AssetListParams = PagedParams & {
  type?: string;
  category?: string;
  technology?: string;
  visibility?: Visibility;
};
