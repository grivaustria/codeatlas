export const runKeys = {
  all: ['runs'] as const,
  item: (uid: string) => [...runKeys.all, uid] as const,
};
