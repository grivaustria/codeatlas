import { useEffect, useState } from 'react';

export const VIEWPORTS = {
  tablet: 768,
  laptop: 1366,
  desktop: 1536,
  wide: 1920,
} as const;

type Size = { width: number; height: number };

function read(): Size {
  return typeof window === 'undefined' ? { width: 0, height: 0 } : { width: window.innerWidth, height: window.innerHeight };
}

/** Window size and breakpoint flags (each a half-open range). Prefer CSS where you can. */
export function useViewport(breakpoints = VIEWPORTS) {
  const [size, setSize] = useState<Size>(read);

  useEffect(() => {
    const onResize = () => setSize(read());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const { width } = size;
  return {
    ...size,
    isMobile: width < breakpoints.tablet,
    isTablet: width >= breakpoints.tablet && width < breakpoints.laptop,
    isLaptop: width >= breakpoints.laptop && width < breakpoints.desktop,
    isDesktop: width >= breakpoints.desktop && width < breakpoints.wide,
    isWide: width >= breakpoints.wide,
  };
}
