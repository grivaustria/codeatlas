import { useMutation, useQueryClient } from '@tanstack/react-query';
import { assetKeys } from '../assets/assets.keys';
import { dashboardKeys } from '../dashboard/dashboard.keys';
import { searchKeys } from '../search/search.keys';
import { createVersion, restoreVersion } from './versions.api';
import { versionKeys } from './versions.keys';
import type { RestoreInput, VersionInput } from './versions.types';

/** Saves a snapshot as a new version (D-13). */
export const useCreateVersion = () => {
  const invalidate = useInvalidateAfterVersion();
  return useMutation({
    mutationFn: ({ assetUid, input }: { assetUid: string; input: VersionInput }) =>
      createVersion(assetUid, input),
    onSuccess: invalidate,
  });
};

/** Restores a version as a new current one (D-41). */
export const useRestoreVersion = () => {
  const invalidate = useInvalidateAfterVersion();
  return useMutation({
    mutationFn: ({
      assetUid,
      version,
      input,
    }: {
      assetUid: string;
      version: string;
      input: RestoreInput;
    }) => restoreVersion(assetUid, version, input),
    onSuccess: invalidate,
  });
};

/** A new version changes histories, currentVersion, updatedAt and docs search. */
const useInvalidateAfterVersion = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: versionKeys.all });
    queryClient.invalidateQueries({ queryKey: assetKeys.all });
    queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    queryClient.invalidateQueries({ queryKey: searchKeys.all });
  };
};
