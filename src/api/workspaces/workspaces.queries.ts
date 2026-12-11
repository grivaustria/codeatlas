import { useQuery } from '@tanstack/react-query';
import { getWorkspace, listScratch, openAssetWorkspace } from './workspaces.api';
import { workspaceKeys } from './workspaces.keys';

/**
 * The asset's workspace with its drafts and the caller's session. Opening is idempotent on the server
 * (POST creates it once), so it is safe as a query. Never refetched in the background: the editor owns
 * the buffers once loaded, and a refetch would not replace unsaved edits anyway.
 */
export const useAssetWorkspace = (assetUid: string | undefined) => {
  return useQuery({
    queryKey: workspaceKeys.forAsset(assetUid ?? ''),
    queryFn: () => openAssetWorkspace(assetUid!),
    enabled: Boolean(assetUid),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
};

/** A scratch project with its drafts; same caching rules as an asset workspace. */
export const useWorkspace = (uid: string, enabled = true) => {
  return useQuery({
    queryKey: workspaceKeys.item(uid),
    queryFn: ({ signal }) => getWorkspace(uid, signal),
    enabled,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
};

/** The Scratch Workspace list (D-35). */
export const useScratchList = (archived: boolean) => {
  return useQuery({
    queryKey: workspaceKeys.scratch(archived),
    queryFn: ({ signal }) => listScratch(archived, signal),
  });
};
