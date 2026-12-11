import { useQuery } from '@tanstack/react-query';
import { useIsSignedIn } from '@/stores/auth-store';
import { getDashboardSummary } from './dashboard.api';
import { dashboardKeys } from './dashboard.keys';

export const useDashboardSummary = () => {
  const signedIn = useIsSignedIn();
  return useQuery({
    queryKey: dashboardKeys.summary(signedIn),
    queryFn: ({ signal }) => getDashboardSummary(signal),
  });
};
