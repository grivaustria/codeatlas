export type TimelineEntry = { id: string; title: string; subtitle: string; period: string };

/** Newest first is up to the caller. Generalised from a hard-coded work history. */
export function SimpleTimeline({ entries }: { entries: TimelineEntry[] }) {
  return (
    <ol className="flex flex-col gap-4 border-l pl-4">
      {entries.map(({ id, title, subtitle, period }) => (
        <li key={id} className="flex flex-col gap-1">
          <span className="text-xl font-bold">{title}</span>
          <span>{subtitle}</span>
          <span className="text-sm text-muted-foreground">{period}</span>
        </li>
      ))}
    </ol>
  );
}
