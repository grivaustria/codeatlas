import { Link } from '@tanstack/react-router';
import { ArrowLeft, PackagePlus } from 'lucide-react';
import { useState } from 'react';
import { useWorkspace } from '@/api/workspaces';
import { ErrorState, LoadingState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';
import type { WorkspaceEditorProps } from '@/components/workspace-editor/workspace-editor';
import { WorkspaceScreen } from '@/components/workspace-editor/workspace-screen';
import { PromoteDialog } from '../promote-dialog';

type ScratchWorkspacePageProps = {
  uid: string;
  /** The code surface; the route leaves it unset (Monaco). Tests pass a plain one. */
  surface?: WorkspaceEditorProps['surface'];
  /** The preview frame; the route leaves it unset (Sandpack). Tests pass a plain one. */
  previewFrame?: WorkspaceEditorProps['previewFrame'];
};

/** A scratch project in the shared editor (FR-SCR-01, D-35), with Promote to asset (FR-SCR-02). */
export const ScratchWorkspacePage = ({ uid, surface, previewFrame }: ScratchWorkspacePageProps) => {
  const workspace = useWorkspace(uid);
  const [loadCount, setLoadCount] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [promoting, setPromoting] = useState(false);

  if (workspace.isError)
    return <ErrorState error={workspace.error} onRetry={() => workspace.refetch()} />;
  if (workspace.isPending) return <LoadingState label="Opening the scratch project…" />;
  const data = workspace.data;

  return (
    <>
      <WorkspaceScreen
        // A reload replaces the editor (and its buffers) with the server's drafts.
        key={`${data.uid}-${loadCount}`}
        workspace={data}
        surface={surface}
        previewFrame={previewFrame}
        onDirtyChange={setDirty}
        onReload={async () => {
          await workspace.refetch();
          setLoadCount((c) => c + 1);
        }}
        header={
          <>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/scratch">
                <ArrowLeft aria-hidden /> Scratch Workspace
              </Link>
            </Button>
            <h1 className="text-lg font-semibold">{data.name}</h1>
            <p className="text-muted-foreground text-sm">
              A private scratch project: it never becomes an asset on its own.
            </p>
            {data.kind === 'scratch' ? (
              <Button size="sm" className="ml-auto" onClick={() => setPromoting(true)}>
                <PackagePlus aria-hidden /> Promote to asset
              </Button>
            ) : null}
          </>
        }
      />
      <PromoteDialog
        open={promoting}
        onOpenChange={setPromoting}
        uid={data.uid}
        name={data.name}
        dirty={dirty}
      />
    </>
  );
};
