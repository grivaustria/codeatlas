export type LabelledGroup = { id: string; title: string; text: string };

/** Heading + text per group, stacked. Generalised from a hard-coded skills list. */
export function LabelledGroups({ groups }: { groups: LabelledGroup[] }) {
  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <section key={group.id} className="flex flex-col gap-1">
          <h3 className="text-xl font-bold">{group.title}</h3>
          <p className="text-muted-foreground">{group.text}</p>
        </section>
      ))}
    </div>
  );
}
