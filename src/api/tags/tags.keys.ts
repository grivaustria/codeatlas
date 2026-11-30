import type { TagListParams } from './tags.types';

export const tagKeys = {
  all: ['tags'] as const,
  list: (params: TagListParams, signedIn: boolean) =>
    [...tagKeys.all, 'list', params, signedIn] as const,
};
