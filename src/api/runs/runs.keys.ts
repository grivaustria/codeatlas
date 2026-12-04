export const runKeys = {
  all: ['runs'] as const,
  availability: () => [...runKeys.all, 'availability'] as const,
  item: (uid: string) => [...runKeys.all, 'item', uid] as const,
};
