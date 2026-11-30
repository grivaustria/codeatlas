export const dashboardKeys = {
  all: ['dashboard'] as const,
  summary: (signedIn: boolean) => [...dashboardKeys.all, 'summary', signedIn] as const,
};
