import { Archive, ArchiveRestore, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { usePreviewDependencies, useSetPreviewDependencyActive } from '@/api/preview';
import type { PreviewDependency } from '@/api/preview';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/state-views';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PreviewPackageDialog } from './preview-package-dialog';
import { PACKAGE_TEMPLATES } from './preview-package-schema';

type PackageRowProps = {
  item: PreviewDependency;
  templateLabel: string;
  busy: boolean;
  onEdit: () => void;
  onToggle: () => void;
};

const PackageRow = ({ item, templateLabel, busy, onEdit, onToggle }: PackageRowProps) => {
  const label = `${item.packageName} (${templateLabel})`;
  return (
    <tr className={item.isActive ? '' : 'text-muted-foreground'}>
      <td className="py-2 font-mono">
        {item.packageName} {item.isActive ? null : <Badge variant="muted">Archived</Badge>}
      </td>
      <td className="py-2 font-mono">{item.versionRange}</td>
      <td className="py-2 text-right">
        <Button variant="ghost" size="icon" aria-label={`Edit ${label}`} onClick={onEdit}>
          <Pencil aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`${item.isActive ? 'Archive' : 'Restore'} ${label}`}
          disabled={busy}
          onClick={onToggle}
        >
          {item.isActive ? <Archive aria-hidden /> : <ArchiveRestore aria-hidden />}
        </Button>
      </td>
    </tr>
  );
};

/** The preview npm allow-list per template (D-28): the owner adds, edits, archives and restores entries. */
export const PreviewPackages = () => {
  const list = usePreviewDependencies();
  const setActive = useSetPreviewDependencyActive();
  const [editing, setEditing] = useState<PreviewDependency | 'new' | null>(null);
  const items = list.data ?? [];

  return (
    <section role="tabpanel" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          Packages previews may import. Anything else is reported and never loaded.
        </p>
        <Button onClick={() => setEditing('new')}>
          <Plus aria-hidden /> Allow package
        </Button>
      </div>
      {list.isPending ? <LoadingState /> : null}
      {list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} /> : null}
      {setActive.isError ? <ErrorState error={setActive.error} /> : null}
      {list.isSuccess && items.length === 0 ? <EmptyState title="No packages allowed yet" /> : null}
      {list.isSuccess && items.length > 0
        ? PACKAGE_TEMPLATES.map((template) => {
            const rows = items.filter((d) => d.template === template.id);
            return (
              <div key={template.id} className="flex flex-col gap-1">
                <h2 className="text-sm font-semibold">{template.label}</h2>
                {rows.length === 0 ? (
                  <p className="text-muted-foreground text-sm">None.</p>
                ) : (
                  <table className="w-full text-sm">
                    <thead className="text-muted-foreground text-left">
                      <tr>
                        <th className="py-2 font-medium">Package</th>
                        <th className="py-2 font-medium">Version range</th>
                        <th className="py-2">
                          <span className="sr-only">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {rows.map((d) => (
                        <PackageRow
                          key={d.uid}
                          item={d}
                          templateLabel={template.label}
                          busy={setActive.isPending}
                          onEdit={() => setEditing(d)}
                          onToggle={() => setActive.mutate({ uid: d.uid, active: !d.isActive })}
                        />
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })
        : null}
      <PreviewPackageDialog
        open={editing !== null}
        onOpenChange={(open) => (open ? null : setEditing(null))}
        item={editing === 'new' || editing === null ? undefined : editing}
      />
    </section>
  );
};
