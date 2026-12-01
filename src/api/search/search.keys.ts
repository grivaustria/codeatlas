export const searchKeys = {
  all: ['search'] as const,
  query: (q: string, signedIn: boolean) => [...searchKeys.all, q, signedIn] as const,
};
