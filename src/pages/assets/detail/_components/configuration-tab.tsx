import type { VersionProperty } from '@/api/versions';
import { PROPERTY_KINDS } from '@/components/configuration/property-kinds';
import { EmptyState } from '@/components/shared/state-views';
import { Badge } from '@/components/ui/badge';

const KIND_LABELS = Object.fromEntries(PROPERTY_KINDS.map((k) => [k.id, k.label]));

const describeSchema = (p: VersionProperty): string => {
  const s = p.schema;
  if (!s) return '';
  const parts = [
    s.options ? `options: ${s.options.join(', ')}` : '',
    s.min !== undefined ? `min ${s.min}` : '',
    s.max !== undefined ? `max ${s.max}` : '',
    s.step !== undefined ? `step ${s.step}` : '',
    s.maxLength !== undefined ? `at most ${s.maxLength} characters` : '',
    s.multiline ? 'multi-line' : '',
    s.itemKind ? `items: ${s.itemKind}` : '',
  ];
  return parts.filter(Boolean).join(' · ');
};

/** The version's configurable properties (FR-RUN-01, D-31); the Preview tab has the live controls. */
export const ConfigurationTab = ({ properties }: { properties: VersionProperty[] }) => {
  if (properties.length === 0)
    return (
      <EmptyState title="No configurable properties">
        The owner can add them in Edit content; they become controls in the Preview tab.
      </EmptyState>
    );

  return (
    <table className="w-full text-sm">
      <thead className="text-muted-foreground text-left">
        <tr>
          <th className="py-2 font-medium">Property</th>
          <th className="py-2 font-medium">Kind</th>
          <th className="py-2 font-medium">Default</th>
          <th className="py-2 font-medium">Options</th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {properties.map((p) => (
          <tr key={p.name}>
            <td className="py-2">
              <span className="font-mono">{p.name}</span>{' '}
              {p.label !== p.name ? <span className="text-muted-foreground">{p.label}</span> : null}{' '}
              {p.isRequired ? <Badge variant="muted">Required</Badge> : null}
            </td>
            <td className="py-2">{KIND_LABELS[p.kind]}</td>
            <td className="py-2 font-mono text-xs">
              {p.defaultValue === null || p.defaultValue === undefined
                ? '—'
                : JSON.stringify(p.defaultValue)}
            </td>
            <td className="text-muted-foreground py-2 text-xs">{describeSchema(p)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};
