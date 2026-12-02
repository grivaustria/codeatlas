import type { PagedParams } from '../api-types';

export type AssetType = {
  uid: string;
  code: string;
  name: string;
  description: string | null;
  icon: string | null;
  sortOrder: number;
  isActive: boolean;
};

export type AssetTypeInput = {
  code: string;
  name: string;
  description?: string | null;
  icon?: string | null;
  sortOrder: number;
};

export type Technology = {
  uid: string;
  code: string;
  name: string;
  language: string;
  sortOrder: number;
  isActive: boolean;
};

export type TechnologyInput = { code: string; name: string; language: string; sortOrder: number };

export type Category = {
  uid: string;
  name: string;
  slug: string;
  description: string | null;
  parentUid: string | null;
  parentName: string | null;
  sortOrder: number;
  assetCount: number;
  isActive: boolean;
};

export type CategoryInput = {
  name: string;
  description?: string | null;
  parentUid?: string | null;
  sortOrder: number;
};

/** A licence an asset can carry (legal programme Phase 3); read-only reference data. */
export type License = {
  uid: string;
  /** Stable code, e.g. `mit`, `all-rights-reserved`. */
  code: string;
  /** Null for all rights reserved (no licence granted). */
  spdxId: string | null;
  name: string;
  summary: string;
  requirements: string;
  /** The steward's official full text; null for all rights reserved. */
  fullTextUrl: string | null;
  sortOrder: number;
  isActive: boolean;
};

export type ReferenceKind = 'assetTypes' | 'technologies' | 'categories';

export type ReferenceParams = PagedParams & { parent?: string };

/** Entity and input shapes per reference resource. */
export type ReferenceEntity = {
  assetTypes: AssetType;
  technologies: Technology;
  categories: Category;
};
export type ReferenceInput = {
  assetTypes: AssetTypeInput;
  technologies: TechnologyInput;
  categories: CategoryInput;
};
