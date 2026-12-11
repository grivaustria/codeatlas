import { useQuery } from '@tanstack/react-query';
import { useIsSignedIn } from '@/stores/auth-store';
import { listPreviewDependencies } from './preview.api';
import { previewKeys } from './preview.keys';

/** The allow-list; `template` narrows it to one template, undefined returns every template. */
export const usePreviewDependencies = (template?: string, enabled = true) => {
  const signedIn = useIsSignedIn();
  return useQuery({
    queryKey: previewKeys.list(template, signedIn),
    queryFn: ({ signal }) => listPreviewDependencies(template, signal),
    enabled,
    staleTime: 5 * 60_000,
  });
};
