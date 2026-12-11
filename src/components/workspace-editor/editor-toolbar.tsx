import {
  Download,
  FileArchive,
  PanelBottom,
  PanelLeft,
  PanelRight,
  Play,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Settings,
  Undo2,
  WandSparkles,
  GitCommitVertical,
} from 'lucide-react';
import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  isPreviewTemplate,
  PREVIEW_TEMPLATES,
  type PreviewTemplate,
} from '@/components/preview/preview-files';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { NativeSelect } from '@/components/ui/native-select';
import { baseName } from '@/utils/workspace-tree';
import type { EditorCommands } from './editor-surface';
import { EditorSettingsDialog } from './editor-settings-dialog';
import { useWorkspace } from './workspace-store';
import { downloadText } from '@/utils/download-text';
import { useReturnFocus } from '@/hooks/use-return-focus';

export type PanelId = 'explorer' | 'preview' | 'bottom';

type EditorToolbarProps = {
  dirty: boolean;
  saving: boolean;
  commands: EditorCommands | null;
  /** Which collapsible panels are open. */
  panels: Record<PanelId, boolean>;
  onSave: () => void;
  onTogglePanel: (panel: PanelId) => void;
  /** Absent for scratch projects, which have no version to reset to. */
  onReset?: () => void;
  /** Save, then create a version (Ctrl+Shift+S); absent for scratch projects (D-38). */
  onCreateVersion?: () => void;
  /** Save, then download the workspace's saved files as a ZIP (D-46). */
  onDownloadZip?: () => void;
  baseVersion: string | null;
  onRun: () => void;
  /** null = infer the template from the files. */
  onTemplateChange: (template: PreviewTemplate | null) => void;
};

const ToolButton = ({
  label,
  children,
  ...props
}: ComponentProps<typeof Button> & { label: string }) => {
  return (
    <Button variant="ghost" size="sm" aria-label={label} title={label} {...props}>
      {children}
    </Button>
  );
};

const Group = ({ children, label }: { children: ReactNode; label: string }) => {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-0.5 border-r pr-1">
      {children}
    </div>
  );
};

/** Save, Create version (Ctrl+Shift+S), Run (Ctrl+Enter), preview template, Format, Undo/Redo, Find, panel toggles, Download, Reset and settings (FR-EDIT-03). */
export const EditorToolbar = (props: EditorToolbarProps) => {
  const { dirty, saving, commands, panels, onSave, onTogglePanel, onReset, baseVersion } = props;
  const { onRun, onTemplateChange } = props;
  const template = useWorkspace((s) => s.template);
  const activePath = useWorkspace((s) => s.activePath);
  const activeContent = useWorkspace((s) => (s.activePath ? s.files[s.activePath] : undefined));
  const [confirmReset, setConfirmReset] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const toggles: { id: PanelId; label: string; icon: typeof PanelLeft }[] = [
    { id: 'explorer', label: 'Explorer', icon: PanelLeft },
    { id: 'preview', label: 'Preview', icon: PanelRight },
    { id: 'bottom', label: 'Problems panel', icon: PanelBottom },
  ];

  const returnFocus = useReturnFocus(confirmReset);
  return (
    <div
      role="toolbar"
      aria-label="Editor"
      className="flex flex-wrap items-center gap-1 border-b px-2 py-1"
    >
      <Group label="File">
        <Button size="sm" onClick={onSave} disabled={!dirty || saving}>
          <Save aria-hidden />
          {saving ? 'Saving…' : 'Save'}
        </Button>
        {props.onCreateVersion ? (
          <Button
            size="sm"
            variant="outline"
            onClick={props.onCreateVersion}
            disabled={saving}
            title="Save, then create a version (Ctrl+Shift+S)"
          >
            <GitCommitVertical aria-hidden />
            Create version…
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="outline"
          onClick={onRun}
          title="Run (Ctrl+Enter): the preview, or the server for C#, Python and SQL"
        >
          <Play aria-hidden />
          Run
        </Button>
        <NativeSelect
          aria-label="Preview template"
          className="h-8 w-auto"
          value={template ?? 'auto'}
          onChange={(event) =>
            onTemplateChange(isPreviewTemplate(event.target.value) ? event.target.value : null)
          }
        >
          <option value="auto">Template: automatic</option>
          {PREVIEW_TEMPLATES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </NativeSelect>
      </Group>
      <Group label="Edit">
        <ToolButton
          label="Format (Ctrl+Shift+F)"
          disabled={!commands}
          onClick={() => commands?.format()}
        >
          <WandSparkles aria-hidden />
        </ToolButton>
        <ToolButton label="Undo" disabled={!commands} onClick={() => commands?.undo()}>
          <Undo2 aria-hidden />
        </ToolButton>
        <ToolButton label="Redo" disabled={!commands} onClick={() => commands?.redo()}>
          <Redo2 aria-hidden />
        </ToolButton>
        <ToolButton label="Find" disabled={!commands} onClick={() => commands?.find()}>
          <Search aria-hidden />
        </ToolButton>
      </Group>
      <Group label="Panels">
        {toggles.map(({ id, label, icon: Icon }) => (
          <ToolButton
            key={id}
            label={label}
            aria-pressed={panels[id]}
            onClick={() => onTogglePanel(id)}
          >
            <Icon aria-hidden />
          </ToolButton>
        ))}
      </Group>
      <div className="flex items-center gap-0.5">
        <ToolButton
          label="Download the active file"
          disabled={!activePath || activeContent === undefined}
          onClick={() => activePath && downloadText(baseName(activePath), activeContent ?? '')}
        >
          <Download aria-hidden />
        </ToolButton>
        {props.onDownloadZip ? (
          <ToolButton label="Download the project as a ZIP" onClick={props.onDownloadZip}>
            <FileArchive aria-hidden />
          </ToolButton>
        ) : null}
        {onReset ? (
          <ToolButton label="Reset to the current version" onClick={() => setConfirmReset(true)}>
            <RotateCcw aria-hidden />
          </ToolButton>
        ) : null}
        <ToolButton label="Editor settings" onClick={() => setSettingsOpen(true)}>
          <Settings aria-hidden />
        </ToolButton>
      </div>

      <EditorSettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
        <DialogContent onCloseAutoFocus={returnFocus}>
          <DialogHeader>
            <DialogTitle>Reset the drafts?</DialogTitle>
            <DialogDescription>
              {baseVersion
                ? 'All drafts, saved or not, are replaced by the files of the current version.'
                : 'All drafts, saved or not, are removed: this asset has no version yet.'}{' '}
              Saved versions are not affected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setConfirmReset(false);
                onReset?.();
              }}
            >
              Reset drafts
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
