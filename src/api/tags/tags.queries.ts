import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useIsSignedIn } from '@/stores/auth-store';
import { listTags } from './tags.api';
import { tagKeys } from './tags.keys';
import type { TagListParams } from './tags.types';

export const useTags = (params: TagListParams) => {
  // Visitors only get tags of Public assets, so the token is part of the cache key.
  const signedIn = useIsSignedIn();
  return useQuery({
    queryKey: tagKeys.list(params, signedIn),
    queryFn: ({ signal }) => listTags(params, signal),
    placeholderData: keepPreviousData,
  });
};

/** Active tags for pickers and filters (first 100, by name). */
export const useTagOptions = () => {
  return useTags({ pageSize: 100 });
};
