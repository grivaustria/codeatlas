import { Link, useBlocker } from '@tanstack/react-router';
import { ArrowLeft, Info } from 'lucide-react';
import { useRef, useState } from 'react';
import { useAsset } from '@/api/assets';
import type { Asset } from '@/api/assets';
import {
  useAssetWorkspace,
  useResetWorkspace,
  useSaveWorkspaceFiles,
  useSaveWorkspaceSession,
  useSetWorkspaceTemplate,
} from '@/api/workspaces';
import type { Workspace } from '@/api/workspaces';
import { ApiError } from '@/api/client';
import { ErrorState, LoadingState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';
import {
  WorkspaceEditor,
  type WorkspaceEditorProps,
} from '@/components/workspace-editor/workspace-editor';

type AssetWorkspacePageProps = {
  slug: string;
  /** The code surface; the route leaves it unset (Monaco). Tests pass a plain one. */
  surface?: WorkspaceEditorProps['surface'];
  /** The preview frame; the route leaves it unset (Sandpack). Tests pass a plain one. */
  previewFrame?: WorkspaceEditorProps['previewFrame'];
};

/** Owner editor for an asset's drafts (FR-EDIT-01…04). Saving keeps drafts; versions come in Phase 6. */
export function AssetWorkspacePage({ slug, surface, previewFrame }: AssetWorkspacePageProps) {
  const asset = useAsset(slug);
  const workspace = useAssetWorkspace(asset.data?.uid);
  const [loadCount, setLoadCount] = useState(0);

  if (asset.isPending) return <LoadingState />;
  if (asset.isError) return <ErrorState error={asset.error} onRetry={() => asset.refetch()} />;
  if (workspace.isError)
    return <ErrorState error={workspace.error} onRetry={() => workspace.refetch()} />;
  if (workspace.isPending) return <LoadingState label="Opening the workspace…" />;

  return (
    <WorkspaceScreen
      // A reload replaces the editor (and its buffers) with the server's drafts.
      key={`${workspace.data.uid}-${loadCount}`}
      asset={asset.data}
      workspace={workspace.data}
      surface={surface}
      previewFrame={previewFrame}
      onReload={async () => {
        await workspace.refetch();
        setLoadCount((c) => c + 1);
      }}
    />
  );
}

type WorkspaceScreenProps = {
  asset: Asset;
  workspace: Workspace;
  surface: WorkspaceEditorProps['surface'];
  previewFrame: WorkspaceEditorProps['previewFrame'];
  onReload: () => Promise<void>;
};

function WorkspaceScreen(props: WorkspaceScreenProps) {
  const { asset, workspace, surface, previewFrame, onReload } = props;
  const saveFiles = useSaveWorkspaceFiles();
  const saveSession = useSaveWorkspaceSession();
  const reset = useResetWorkspace();
  const setTemplate = useSetWorkspaceTemplate();
  const dirty = useRef(false);

  useBlocker({
    shouldBlockFn: () =>
      dirty.current && !window.confirm('Leave without saving? Unsaved drafts will be lost.'),
    enableBeforeUnload: () => dirty.current,
  });

  const conflict = saveFiles.error instanceof ApiError && saveFiles.error.status === 409;
  const stale =
    workspace.currentVersion !== null && workspace.currentVersion !== workspace.baseVersion;

  const banner = (
    <>
      {stale ? (
        <div role="status" className="bg-muted flex items-center gap-2 border-b px-3 py-2 text-sm">
          <Info className="size-4 shrink-0" aria-hidden />
          Version {workspace.currentVersion} is newer than these drafts (based on{' '}
          {workspace.baseVersion ?? 'no version'}). Use Reset to load it.
        </div>
      ) : null}
      {conflict ? (
        <div role="alert" className="flex flex-wrap items-center gap-2 border-b px-3 py-2 text-sm">
          <span className="text-destructive">
            These drafts were saved somewhere else after you opened them.
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (window.confirm('Reload the saved drafts? Your unsaved changes here are lost.'))
                void onReload();
            }}
          >
            Reload drafts
          </Button>
        </div>
      ) : null}
      {saveFiles.isError && !conflict ? <ErrorState error={saveFiles.error} /> : null}
      {reset.isError ? <ErrorState error={reset.error} /> : null}
      {setTemplate.isError ? <ErrorState error={setTemplate.error} /> : null}
    </>
  );

  return (
    <div className="flex h-[calc(100dvh-6.5rem)] min-h-[32rem] flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/assets/$slug" params={{ slug: asset.slug }}>
            <ArrowLeft aria-hidden /> {asset.name}
          </Link>
        </Button>
        <h1 className="text-lg font-semibold">Editor</h1>
        <p className="text-muted-foreground text-sm">
          Save keeps drafts only; saved versions do not change. The preview runs your edits on a
          separate bundler origin (CodeSandbox's by default), never inside this app.
        </p>
      </div>
      <div className="min-h-0 flex-1">
        <WorkspaceEditor
          workspace={workspace}
          onSave={(input) => saveFiles.mutateAsync({ uid: workspace.uid, input })}
          onSessionChange={(input) => saveSession.mutate({ uid: workspace.uid, input })}
          onReset={() => reset.mutateAsync(workspace.uid)}
          onDirtyChange={(value) => {
            dirty.current = value;
          }}
          banner={banner}
          surface={surface}
          previewFrame={previewFrame}
          onTemplateChange={(template) => setTemplate.mutateAsync({ uid: workspace.uid, template })}
        />
      </div>
    </div>
  );
}
