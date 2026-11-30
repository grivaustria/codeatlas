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
