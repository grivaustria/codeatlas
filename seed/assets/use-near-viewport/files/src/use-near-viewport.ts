import { useEffect, useState, type RefObject } from 'react';

/** True once `target` is within `rootMargin` of the viewport; stays true afterwards. */
export function useNearViewport(target: RefObject<HTMLElement | null>, rootMargin = '200px'): boolean {
  const [near, setNear] = useState(false);

  useEffect(() => {
    const element = target.current;
    if (!element || near) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { rootMargin }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [target, near, rootMargin]);

  return near;
}
