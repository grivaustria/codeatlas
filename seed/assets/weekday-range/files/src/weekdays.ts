/** 0 = Sunday … 6 = Saturday, as Date.getDay(). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

function parseDay(text: string): Weekday {
  const index = NAMES.findIndex((n) => n.toLowerCase() === text.trim().slice(0, 3).toLowerCase());
  if (index < 0) throw new Error(`Unknown weekday "${text}".`);
  return index as Weekday;
}

/** "Mon-Fri" → [1,2,3,4,5]; "Fri-Mon" wraps → [5,6,0,1]; "Mon,Wed" → [1,3]. Sorted Mon…Sun. */
export function expandWeekdays(spec: string): Weekday[] {
  const days = new Set<Weekday>();
  spec.split(',').filter((part) => part.trim()).forEach((part) => {
    const [from, to] = part.split('-');
    const start = parseDay(from);
    const end = to === undefined ? start : parseDay(to);
    for (let d = start; ; d = ((d + 1) % 7) as Weekday) {
      days.add(d);
      if (d === end) break;
    }
  });
  return [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
}

export const weekdayLabel = (day: Weekday): string => NAMES[day];

/** [1,2,3,4,5] → "Mon–Fri"; [1,3,5] → "Mon, Wed, Fri". */
export function formatWeekdays(days: Weekday[]): string {
  const sorted = [...new Set(days)].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  const runs: Weekday[][] = [];
  sorted.forEach((d) => {
    const run = runs[runs.length - 1];
    if (run && (run[run.length - 1] + 1) % 7 === d) run.push(d);
    else runs.push([d]);
  });
  return runs.map((r) => (r.length > 2 ? `${NAMES[r[0]]}–${NAMES[r[r.length - 1]]}` : r.map((d) => NAMES[d]).join(', '))).join(', ');
}
