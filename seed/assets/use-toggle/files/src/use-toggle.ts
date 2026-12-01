import { useCallback, useEffect, useState } from 'react';

/** `[on, toggle, set]`. The state follows `initialState` when that prop changes. */
export function useToggle(initialState = false) {
  const [state, setState] = useState(initialState);

  useEffect(() => {
    setState(initialState);
  }, [initialState]);

  const toggle = useCallback(() => setState((previous) => !previous), []);

  return [state, toggle, setState] as const;
}
