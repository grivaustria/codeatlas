export type BreakpointName = 'mobileSm' | 'mobileMd' | 'mobileLg' | 'tablet' | 'laptop' | 'laptopLg' | 'desktop' | 'max';

const breakpointValues: Record<BreakpointName, string> = {
  mobileSm: '20em', // 320px
  mobileMd: '23.4375em', // 375px
  mobileLg: '26.5625em', // 425px
  tablet: '37.5em', // 600px
  laptop: '64em', // 1024px
  laptopLg: '90em', // 1440px
  desktop: '112.5em', // 1800px
  max: '160em', // 2560px
};

/** One pixel in em, so max-width queries do not overlap the next min-width. */
const ONE_PX_EM = 0.0625;

export const emToNumber = (emValue: string): number => parseFloat(emValue);

const names = Object.keys(breakpointValues) as BreakpointName[];

/** `@media (min-width: …)` per breakpoint. */
export const breakpoints = Object.fromEntries(
  names.map((name) => [name, `@media (min-width: ${breakpointValues[name]})`])
) as Record<BreakpointName, string>;

/** `@media (max-width: …)` per breakpoint (one pixel below it). */
export const breakpointsMax = Object.fromEntries(
  names.map((name) => [name, `@media (max-width: ${(emToNumber(breakpointValues[name]) - ONE_PX_EM).toFixed(4)}em)`])
) as Record<BreakpointName, string>;

/** From `min` up to just below `max`. */
export function breakpointsBetween(min: BreakpointName, max: BreakpointName): string {
  const upper = (emToNumber(breakpointValues[max]) - ONE_PX_EM).toFixed(4);
  return `@media (min-width: ${breakpointValues[min]}) and (max-width: ${upper}em)`;
}

export const isValidBreakpoint = (value: string): value is BreakpointName => value in breakpointValues;

export const getBreakpointValue = (name: BreakpointName): string => breakpointValues[name];
