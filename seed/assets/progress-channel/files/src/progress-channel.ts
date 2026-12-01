type Listener = (progress: number) => void;

export type ProgressChannel = {
  /** The latest value; read it in animation frames without subscribing. */
  readonly current: () => number;
  publish: (progress: number) => void;
  /** Calls `listener` now with the latest value and on every publish; returns an unsubscribe. */
  subscribe: (listener: Listener) => () => void;
};

/**
 * Mutable, non-reactive progress shared by one writer (e.g. a scroll timeline) and many readers
 * (e.g. a canvas scene). Kept out of React state so updates never trigger re-renders.
 */
export function createProgressChannel(initial = 0): ProgressChannel {
  let progress = initial;
  const listeners = new Set<Listener>();
  return {
    current: () => progress,
    publish: (next) => {
      progress = next;
      listeners.forEach((listener) => listener(next));
    },
    subscribe: (listener) => {
      listeners.add(listener);
      listener(progress);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
