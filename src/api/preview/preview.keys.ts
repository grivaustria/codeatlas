export const previewKeys = {
  all: ['preview-dependencies'] as const,
  list: (template: string | undefined, signedIn: boolean) =>
    [...previewKeys.all, template ?? 'all', signedIn] as const,
};
