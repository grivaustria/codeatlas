export const workspaceKeys = {
  all: ['workspaces'] as const,
  forAsset: (assetUid: string) => [...workspaceKeys.all, 'asset', assetUid] as const,
};
