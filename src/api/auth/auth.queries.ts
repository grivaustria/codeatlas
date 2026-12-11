import { useQuery } from '@tanstack/react-query';
import { useIsSignedIn } from '@/stores/auth-store';
import { getCurrentUser } from './auth.api';
import { authKeys } from './auth.keys';

export const useCurrentUser = () => {
  const signedIn = useIsSignedIn();
  return useQuery({
    queryKey: authKeys.me(),
    queryFn: ({ signal }) => getCurrentUser(signal),
    enabled: signedIn,
  });
};
