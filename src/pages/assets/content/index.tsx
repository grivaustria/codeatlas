import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useBlocker, useNavigate } from '@tanstack/react-router';
import { Save } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useAsset } from '@/api/assets';
import type { Asset } from '@/api/assets';
import { useCreateVersion, useVersion } from '@/api/versions';
import type { VersionDetail } from '@/api/versions';
import { SaveVersionDialog } from '@/components/shared/save-version-dialog';
import { ErrorState, LoadingState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';
import { toSnapshotBody, type SnapshotBody } from '@/utils/version-input';
import {
  contentSchema,
  toFormValues,
  toSnapshotBodyFromForm,
  type ContentValues,
} from './content-schema';
import { CONTENT_PARTS, type ContentPart } from './content-parts';
import { DependenciesSection } from './dependencies-section';
import { DocsSection } from './docs-section';
import { ExamplesSection } from './examples-section';
import { PropertiesSection } from './properties-section';

const PART_LABELS: Record<ContentPart, string> = {
  docs: 'Documentation',
  examples: 'Examples',
  dependencies: 'Dependencies',
  properties: 'Properties',
};

type AssetContentPageProps = { slug: string; part?: ContentPart; section?: string };

/**
 * Owner editor for an asset's documentation, examples, dependencies and properties; saving creates a new
 * version (FR-VER-02, D-13). Files keep the loaded version's content: code changes go through the editor (D-39).
 */
export const AssetContentPage = ({ slug, part, section }: AssetContentPageProps) => {
  const asset = useAsset(slug);
  const hasVersion = Boolean(asset.data?.currentVersion);
  const version = useVersion(asset.data?.uid, 'current', hasVersion);

  if (asset.isPending || (hasVersion && version.isPending)) return <LoadingState />;
  if (asset.isError) return <ErrorState error={asset.error} onRetry={() => asset.refetch()} />;
  if (version.isError)
    return <ErrorState error={version.error} onRetry={() => version.refetch()} />;

  return (
    <ContentEditor
      key={`${asset.data.uid}-${asset.data.currentVersion ?? 'none'}`}
      asset={asset.data}
      version={hasVersion ? version.data : undefined}
      initialPart={part ?? 'docs'}
      initialSection={section}
    />
  );
};

type ContentEditorProps = {
  asset: Asset;
  version: VersionDetail | undefined;
  initialPart: ContentPart;
  initialSection?: string;
};

const ContentEditor = ({ asset, version, initialPart, initialSection }: ContentEditorProps) => {
  const navigate = useNavigate();
  const [part, setPart] = useState<ContentPart>(initialPart);
  const [pending, setPending] = useState<SnapshotBody | null>(null);
  const createVersion = useCreateVersion();
  const leaving = useRef(false);
  const defaults = useMemo(() => {
    const names = Object.fromEntries(
      (version?.dependencies ?? []).flatMap((d) => (d.asset ? [[d.asset.uid, d.asset.name]] : []))
    );
    return toFormValues(toSnapshotBody(version), names);
  }, [version]);
  const form = useForm<ContentValues>({
    resolver: zodResolver(contentSchema),
    defaultValues: defaults,
  });
  const dirty = form.formState.isDirty;

  useBlocker({
    shouldBlockFn: () => {
      if (leaving.current || !form.formState.isDirty) return false;
      return !window.confirm('Leave without saving? Your changes will be lost.');
    },
    enableBeforeUnload: () => !leaving.current && form.formState.isDirty,
  });

  const onSubmit = form.handleSubmit((values) => setPending(toSnapshotBodyFromForm(values)));
  const invalidParts = CONTENT_PARTS.filter((p) => Boolean(form.formState.errors[p]));

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={onSubmit} className="flex max-w-6xl flex-col gap-4">
        <nav aria-label="Breadcrumb" className="text-muted-foreground text-sm">
          <Link to="/assets/$slug" params={{ slug: asset.slug }} className="hover:underline">
            {asset.name}
          </Link>{' '}
          / Edit content
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Edit {asset.name}</h1>
            <p className="text-muted-foreground text-sm">
              {version
                ? `Editing version ${version.version}. Saving creates a new version; old ones never change.`
                : 'No version yet. Saving creates version 1.0.0.'}{' '}
              Code changes happen in the{' '}
              <Link
                to="/assets/$slug/workspace"
                params={{ slug: asset.slug }}
                className="underline underline-offset-4"
              >
                editor
              </Link>
              ; this page keeps the files of version {version?.version ?? '1.0.0'} as they are.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {dirty ? <span className="text-muted-foreground text-sm">Unsaved changes</span> : null}
            <Button type="submit">
              <Save aria-hidden /> Save version…
            </Button>
          </div>
        </div>

        <div role="tablist" aria-label="Content" className="flex flex-wrap gap-1 border-b">
          {CONTENT_PARTS.map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={part === p}
              onClick={() => setPart(p)}
              className={cn(
                'focus-visible:ring-ring/50 -mb-px border-b-2 px-3 py-2 text-sm outline-none focus-visible:ring-[3px]',
                part === p
                  ? 'border-primary font-medium'
                  : 'text-muted-foreground border-transparent',
                invalidParts.includes(p) ? 'text-destructive' : null
              )}
            >
              {PART_LABELS[p]}
              {invalidParts.includes(p) ? ' (check)' : null}
            </button>
          ))}
        </div>
        {invalidParts.length > 0 ? (
          <p role="alert" className="text-destructive text-sm">
            Fix the marked fields in: {invalidParts.map((p) => PART_LABELS[p]).join(', ')}.
          </p>
        ) : null}

        <div role="tabpanel" aria-label={PART_LABELS[part]}>
          {part === 'docs' ? <DocsSection initialSection={initialSection} /> : null}
          {part === 'examples' ? <ExamplesSection /> : null}
          {part === 'dependencies' ? <DependenciesSection assetUid={asset.uid} /> : null}
          {part === 'properties' ? <PropertiesSection /> : null}
        </div>
      </form>

      <SaveVersionDialog
        open={pending !== null}
        onOpenChange={(open) => (open ? null : setPending(null))}
        baseVersion={version?.version ?? null}
        onSubmit={(choice) =>
          createVersion.mutateAsync({
            assetUid: asset.uid,
            input: {
              ...(pending ?? toSnapshotBody(undefined)),
              ...choice,
              baseVersion: version?.version ?? null,
            },
          })
        }
        onSaved={() => {
          leaving.current = true;
          setPending(null);
          navigate({
            to: '/assets/$slug',
            params: { slug: asset.slug },
            search: { tab: 'history' },
          });
        }}
      />
    </FormProvider>
  );
};
