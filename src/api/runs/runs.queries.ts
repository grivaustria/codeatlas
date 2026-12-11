import { useQuery } from '@tanstack/react-query';
import { getRun, getRunAvailability } from './runs.api';
import { runKeys } from './runs.keys';
import type { Run } from './runs.types';

/** How often an active run is polled. */
export const RUN_POLL_MS = 1000;

export const isActiveRun = (run: Run | undefined) =>
  run?.status === 'queued' || run?.status === 'running';

/** Deployment configuration: it does not change while the app is open. */
export const useRunAvailability = () => {
  return useQuery({
    queryKey: runKeys.availability(),
    queryFn: ({ signal }) => getRunAvailability(signal),
    staleTime: Infinity,
  });
};

/** A run, polled while it is queued or running; a finished run never changes again. */
export const useRun = (uid: string | null) => {
  return useQuery({
    queryKey: runKeys.item(uid ?? ''),
    queryFn: ({ signal }) => getRun(uid!, signal),
    enabled: Boolean(uid),
    refetchInterval: (query) => (isActiveRun(query.state.data) ? RUN_POLL_MS : false),
    refetchOnWindowFocus: false,
  });
};
