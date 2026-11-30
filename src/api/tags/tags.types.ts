import type { PagedParams } from '../api-types';

export type Tag = {
  uid: string;
  name: string;
  slug: string;
  /** Active assets carrying the tag (Public ones only, for visitors). */
  assetCount: number;
  isActive: boolean;
};

export type TagInput = { name: string };

export type TagListParams = PagedParams;
