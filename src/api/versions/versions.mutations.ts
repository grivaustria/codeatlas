import { useMutation, useQueryClient } from '@tanstack/react-query';
import { assetKeys } from '../assets/assets.keys';
import { dashboardKeys } from '../dashboard/dashboard.keys';
import { searchKeys } from '../search/search.keys';
import { createVersion } from './versions.api';
import { versionKeys } from './versions.keys';
import type { VersionInput } from './versions.types';

/** Saves a snapshot as a new version (D-13). */
export function useCreateVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ assetUid, input }: { assetUid: string; input: VersionInput }) =>
      createVersion(assetUid, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: versionKeys.all });
      // currentVersion, updatedAt and docs search change with it.
      queryClient.invalidateQueries({ queryKey: assetKeys.all });
      queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
      queryClient.invalidateQueries({ queryKey: searchKeys.all });
    },
  });
}
