import { useDownloadExport } from '@/api/import-export';
import { useCancelRun, useRun, useRunAvailability, useStartWorkspaceRun } from '@/api/runs';
import { useBlocker } from '@tanstack/react-router';
import { Info } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import {
  useCreateWorkspaceVersion,
  useResetWorkspace,
  useSaveWorkspaceFiles,
  useSaveWorkspaceSession,
  useSetWorkspaceTemplate,
} from '@/api/workspaces';
import type { Workspace } from '@/api/workspaces';
import { ApiError } from '@/api/client';
import { ErrorState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';
import { WorkspaceEditor, type WorkspaceEditorProps } from './workspace-editor';

/** Shown when this deployment has server runs off (D-58). */
export const RUNS_OFF_MESSAGE =
  'Server runs (C#, Python, SQL) are off on this deployment. Browser previews still work.';

type WorkspaceScreenProps = {
  workspace: Workspace;
  /** The page header: back link, title and page actions. */
  header: ReactNode;
  surface: WorkspaceEditorProps['surface'];
  previewFrame: WorkspaceEditorProps['previewFrame'];
  /** Replaces the editor with the server's drafts. */
  onReload: () => Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
  properties?: WorkspaceEditorProps['properties'];
};

/**
 * The editor wired to the workspace API: saves, session, template and (asset workspaces only) Reset.
 * Shared by the asset editor and the Scratch Workspace (D-35).
 */
export const WorkspaceScreen = (props: WorkspaceScreenProps) => {
  const { workspace, header, surface, previewFrame, onReload, onDirtyChange, properties } = props;
  const saveFiles = useSaveWorkspaceFiles();
  const saveSession = useSaveWorkspaceSession();
  const reset = useResetWorkspace();
  const setTemplate = useSetWorkspaceTemplate();
  const createVersion = useCreateWorkspaceVersion();
  const exportZip = useDownloadExport();
  const [runUid, setRunUid] = useState<string | null>(null);
  const startRun = useStartWorkspaceRun();
  const cancelRun = useCancelRun();
  const currentRun = useRun(runUid);
  const runAvailability = useRunAvailability();
  const dirty = useRef(false);

  useBlocker({
    shouldBlockFn: () =>
      dirty.current && !window.confirm('Leave without saving? Unsaved drafts will be lost.'),
    enableBeforeUnload: () => dirty.current,
  });

  const conflict = saveFiles.error instanceof ApiError && saveFiles.error.status === 409;
  const stale =
    workspace.kind === 'asset' &&
    workspace.currentVersion !== null &&
    workspace.currentVersion !== workspace.baseVersion;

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
      {exportZip.isError ? <ErrorState error={exportZip.error} /> : null}
    </>
  );

  return (
    <div className="flex h-[calc(100dvh-6.5rem)] min-h-[32rem] flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">{header}</div>
      <div className="min-h-0 flex-1">
        <WorkspaceEditor
          workspace={workspace}
          onSave={(input) => saveFiles.mutateAsync({ uid: workspace.uid, input })}
          onSessionChange={(input) => saveSession.mutate({ uid: workspace.uid, input })}
          onReset={workspace.kind === 'asset' ? () => reset.mutateAsync(workspace.uid) : undefined}
          onCreateVersion={
            workspace.kind === 'asset'
              ? (input) => createVersion.mutateAsync({ uid: workspace.uid, input })
              : undefined
          }
          serverRun={{
            run: currentRun.data ?? null,
            starting: startRun.isPending,
            error: startRun.error ?? currentRun.error ?? cancelRun.error,
            onStart: async () => {
              startRun.reset();
              const run = await startRun.mutateAsync(workspace.uid);
              setRunUid(run.uid);
            },
            onCancel: () => {
              if (runUid) cancelRun.mutate(runUid);
            },
            disabledReason: runAvailability.data?.enabled === false ? RUNS_OFF_MESSAGE : undefined,
          }}
          onExportZip={() =>
            exportZip.mutateAsync({
              kind: 'workspace',
              workspaceUid: workspace.uid,
              name: `${workspace.assetSlug ?? 'scratch'}-workspace`,
            })
          }
          onDirtyChange={(value) => {
            dirty.current = value;
            onDirtyChange?.(value);
          }}
          banner={banner}
          surface={surface}
          previewFrame={previewFrame}
          properties={properties}
          onTemplateChange={(template) => setTemplate.mutateAsync({ uid: workspace.uid, template })}
        />
      </div>
    </div>
  );
};
