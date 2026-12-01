import { useQuery } from '@tanstack/react-query';
import { getRun } from './runs.api';
import { runKeys } from './runs.keys';
import type { Run } from './runs.types';

/** How often an active run is polled. */
export const RUN_POLL_MS = 1000;

export const isActiveRun = (run: Run | undefined) =>
  run?.status === 'queued' || run?.status === 'running';

/** A run, polled while it is queued or running; a finished run never changes again. */
export function useRun(uid: string | null) {
  return useQuery({
    queryKey: runKeys.item(uid ?? ''),
    queryFn: ({ signal }) => getRun(uid!, signal),
    enabled: Boolean(uid),
    refetchInterval: (query) => (isActiveRun(query.state.data) ? RUN_POLL_MS : false),
    refetchOnWindowFocus: false,
  });
}
