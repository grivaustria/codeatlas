import { useQuery } from '@tanstack/react-query';
import { openAssetWorkspace } from './workspaces.api';
import { workspaceKeys } from './workspaces.keys';

/**
 * The asset's workspace with its drafts and the caller's session. Opening is idempotent on the server
 * (POST creates it once), so it is safe as a query. Never refetched in the background: the editor owns
 * the buffers once loaded, and a refetch would not replace unsaved edits anyway.
 */
export function useAssetWorkspace(assetUid: string | undefined) {
  return useQuery({
    queryKey: workspaceKeys.forAsset(assetUid ?? ''),
    queryFn: () => openAssetWorkspace(assetUid!),
    enabled: Boolean(assetUid),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
