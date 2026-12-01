/** Slow start, fast middle, slow end. `t` from 0 to 1 → progress from 0 to 1. */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}
