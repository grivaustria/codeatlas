import { Link } from '@tanstack/react-router';
import { Package, Boxes } from 'lucide-react';
import type { VersionDependency, VersionExample } from '@/api/versions';
import { CodeBlock } from '@/components/shared/code-block';
import { EmptyState } from '@/components/shared/state-views';
import { Badge } from '@/components/ui/badge';

const prettyJson = (json: string) => {
  try {
    return JSON.stringify(JSON.parse(json), null, 2);
  } catch {
    return json;
  }
};

/** Usage examples; helpers may add input/output JSON, shown as data and never evaluated. */
export const ExamplesTab = ({
  examples,
  language,
}: {
  examples: VersionExample[];
  language?: string;
}) => {
  if (examples.length === 0) return <EmptyState title="No examples yet" />;
  return (
    <ol className="flex flex-col gap-6">
      {examples.map((e, i) => (
        <li key={`${i}-${e.title}`} className="flex flex-col gap-2">
          <h2 className="font-semibold">{e.title}</h2>
          {e.description ? <p className="text-muted-foreground text-sm">{e.description}</p> : null}
          {e.sampleCode ? (
            <CodeBlock code={e.sampleCode} language={language} title="Example" />
          ) : null}
          {e.inputJson || e.expectedOutputJson ? (
            <div className="grid gap-2 md:grid-cols-2">
              {e.inputJson ? (
                <CodeBlock code={prettyJson(e.inputJson)} language="json" title="Input" />
              ) : null}
              {e.expectedOutputJson ? (
                <CodeBlock
                  code={prettyJson(e.expectedOutputJson)}
                  language="json"
                  title="Expected output"
                />
              ) : null}
            </div>
          ) : null}
        </li>
      ))}
    </ol>
  );
};

/** Packages and other assets this version needs. */
export const DependenciesTab = ({ dependencies }: { dependencies: VersionDependency[] }) => {
  if (dependencies.length === 0) return <EmptyState title="No dependencies" />;
  return (
    <ul className="divide-y rounded-lg border">
      {dependencies.map((d) => (
        <li
          key={`${d.kind}-${d.packageName ?? d.asset?.uid}`}
          className="flex items-center gap-3 p-3 text-sm"
        >
          {d.asset ? (
            <Boxes className="text-muted-foreground size-4" aria-hidden />
          ) : (
            <Package className="text-muted-foreground size-4" aria-hidden />
          )}
          <span className="flex-1">
            {d.asset ? (
              <Link
                to="/assets/$slug"
                params={{ slug: d.asset.slug }}
                className="font-medium hover:underline"
              >
                {d.asset.name}
              </Link>
            ) : (
              <span className="font-mono">{d.packageName}</span>
            )}
          </span>
          {d.versionRange ? <span className="font-mono text-xs">{d.versionRange}</span> : null}
          <Badge variant="outline">{d.kind === 'asset' ? 'asset' : d.kind}</Badge>
        </li>
      ))}
    </ul>
  );
};
