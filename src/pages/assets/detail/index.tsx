import { Link } from '@tanstack/react-router';
import { Archive, ArchiveRestore, Lock, Pencil } from 'lucide-react';
import { useAsset, useSetAssetActive } from '@/api/assets';
import { ErrorState, LoadingState } from '@/components/shared/state-views';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { sectionByTypeCode } from '@/constants/library-sections';
import { useIsSignedIn } from '@/stores/auth-store';

/** Sections of the detail page that later phases fill in (FR-LIB-03). Shown, never mocked. */
const COMING = [
  { label: 'Preview', phase: 'Phase 4' },
  { label: 'Configuration', phase: 'Phase 5' },
  { label: 'Source', phase: 'Phase 2' },
  { label: 'Examples', phase: 'Phase 2' },
  { label: 'Dependencies', phase: 'Phase 2' },
  { label: 'Documentation', phase: 'Phase 2' },
  { label: 'Versions', phase: 'Phase 6' },
];

export function AssetDetailPage({ slug }: { slug: string }) {
  const asset = useAsset(slug);
  const signedIn = useIsSignedIn();
  const setActive = useSetAssetActive();

  if (asset.isPending) return <LoadingState />;
  if (asset.isError) return <ErrorState error={asset.error} onRetry={() => asset.refetch()} />;

  const a = asset.data;
  const section = sectionByTypeCode(a.type.code);

  return (
    <article className="flex max-w-4xl flex-col gap-6">
      <nav aria-label="Breadcrumb" className="text-muted-foreground text-sm">
        {section ? (
          <Link
            to="/library/$section"
            params={{ section: section.section }}
            className="hover:underline"
          >
            {section.label}
          </Link>
        ) : (
          a.type.name
        )}{' '}
        / {a.name}
      </nav>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold">{a.name}</h1>
          <p className="text-muted-foreground">{a.summary}</p>
          <div className="flex flex-wrap gap-1.5">
            <Badge>{a.type.name}</Badge>
            {a.technology ? <Badge variant="outline">{a.technology.name}</Badge> : null}
            {a.category ? <Badge variant="outline">{a.category.name}</Badge> : null}
            {a.visibility === 'Private' ? (
              <Badge variant="muted">
                <Lock className="size-3" aria-hidden /> Private
              </Badge>
            ) : (
              <Badge variant="success">Public</Badge>
            )}
            {!a.isActive ? <Badge variant="muted">Archived</Badge> : null}
          </div>
        </div>
        {signedIn ? (
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link to="/assets/$slug/edit" params={{ slug: a.slug }}>
                <Pencil aria-hidden /> Edit
              </Link>
            </Button>
            <Button
              variant="outline"
              disabled={setActive.isPending}
              onClick={() => setActive.mutate({ uid: a.uid, active: !a.isActive })}
            >
              {a.isActive ? <Archive aria-hidden /> : <ArchiveRestore aria-hidden />}
              {a.isActive ? 'Archive' : 'Restore'}
            </Button>
          </div>
        ) : null}
      </header>
      {setActive.isError ? <ErrorState error={setActive.error} /> : null}

      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-lg border p-4 text-sm">
        <dt className="text-muted-foreground">Created</dt>
        <dd>{new Date(a.createdAt).toLocaleString()}</dd>
        <dt className="text-muted-foreground">Last updated</dt>
        <dd>{a.updatedAt ? new Date(a.updatedAt).toLocaleString() : '—'}</dd>
        <dt className="text-muted-foreground">Slug</dt>
        <dd className="font-mono">{a.slug}</dd>
      </dl>

      <section aria-label="Coming in later phases" className="flex flex-col gap-2">
        <h2 className="font-semibold">More about this asset</h2>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {COMING.map((c) => (
            <li
              key={c.label}
              className="text-muted-foreground flex items-center justify-between rounded-md border p-3 text-sm"
              aria-disabled
            >
              {c.label}
              <Badge variant="muted">{c.phase}</Badge>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
