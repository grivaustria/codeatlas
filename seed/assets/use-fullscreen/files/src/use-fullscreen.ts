import { useEffect, useState, type RefObject } from 'react';

/** Fullscreen for one element. `supported` is false where the browser has no Fullscreen API (iOS Safari). */
export function useFullscreen(target: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState(false);
  const supported = typeof document !== 'undefined' && Boolean(document.fullscreenEnabled);

  useEffect(() => {
    const element = target.current;
    const onChange = () => setActive(Boolean(element) && document.fullscreenElement === element);
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      if (element && document.fullscreenElement === element) void document.exitFullscreen().catch(() => undefined);
    };
  }, [target]);

  const toggle = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
      return;
    }
    void target.current?.requestFullscreen().catch(() => undefined);
  };

  return { supported, active, toggle };
}

export type Fullscreen = ReturnType<typeof useFullscreen>;
