import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useAsset } from '@/api/assets';
import { useVersion } from '@/api/versions';
import { useAssetWorkspace } from '@/api/workspaces';
import { ErrorState, LoadingState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';
import type { WorkspaceEditorProps } from '@/components/workspace-editor/workspace-editor';
import { WorkspaceScreen } from '@/components/workspace-editor/workspace-screen';

type AssetWorkspacePageProps = {
  slug: string;
  /** The code surface; the route leaves it unset (Monaco). Tests pass a plain one. */
  surface?: WorkspaceEditorProps['surface'];
  /** The preview frame; the route leaves it unset (Sandpack). Tests pass a plain one. */
  previewFrame?: WorkspaceEditorProps['previewFrame'];
};

/** Owner editor for an asset's drafts (FR-EDIT-01…04). Saving keeps drafts; versions come in Phase 6. */
export const AssetWorkspacePage = ({ slug, surface, previewFrame }: AssetWorkspacePageProps) => {
  const asset = useAsset(slug);
  const workspace = useAssetWorkspace(asset.data?.uid);
  const baseVersion = workspace.data?.baseVersion;
  // The Props panel follows the version the drafts came from; the editor does not wait for it.
  const base = useVersion(asset.data?.uid, baseVersion ?? 'current', Boolean(baseVersion));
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
      workspace={workspace.data}
      surface={surface}
      previewFrame={previewFrame}
      properties={base.data?.properties}
      onReload={async () => {
        await workspace.refetch();
        setLoadCount((c) => c + 1);
      }}
      header={
        <>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/assets/$slug" params={{ slug: asset.data.slug }}>
              <ArrowLeft aria-hidden /> {asset.data.name}
            </Link>
          </Button>
          <h1 className="text-lg font-semibold">Editor</h1>
          <p className="text-muted-foreground text-sm">
            Save keeps drafts only; saved versions do not change. The preview runs your edits on a
            separate bundler origin (CodeSandbox&apos;s by default), never inside this app.
          </p>
        </>
      }
    />
  );
};
