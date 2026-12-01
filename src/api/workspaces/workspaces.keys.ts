export const workspaceKeys = {
  all: ['workspaces'] as const,
  forAsset: (assetUid: string) => [...workspaceKeys.all, 'asset', assetUid] as const,
  item: (uid: string) => [...workspaceKeys.all, 'item', uid] as const,
  scratch: (archived: boolean) => [...workspaceKeys.all, 'scratch', archived] as const,
};
