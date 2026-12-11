import { useQuery } from '@tanstack/react-query';
import { getHealth } from './health.api';
import { healthKeys } from './health.keys';

export const useHealth = () => {
  return useQuery({
    queryKey: healthKeys.all,
    queryFn: ({ signal }) => getHealth(signal),
    staleTime: 30 * 1000,
  });
};
