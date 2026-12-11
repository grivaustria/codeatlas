import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useWorkspace } from './workspace-store';
import { useReturnFocus } from '@/hooks/use-return-focus';

const FONT_SIZES = [12, 13, 14, 15, 16, 18, 20, 24];

type EditorSettingsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Live editor settings (D-22): applied at once and saved with the session. */
export const EditorSettingsDialog = ({ open, onOpenChange }: EditorSettingsDialogProps) => {
  const settings = useWorkspace((s) => s.settings);
  const setSettings = useWorkspace((s) => s.setSettings);

  const returnFocus = useReturnFocus(open);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={returnFocus}>
        <DialogHeader>
          <DialogTitle>Editor settings</DialogTitle>
          <DialogDescription>Changes apply now and are restored when you reopen.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 items-center gap-3 text-sm">
          <Label htmlFor="editor-font-size">Font size</Label>
          <NativeSelect
            id="editor-font-size"
            value={settings.fontSize}
            onChange={(event) => setSettings({ fontSize: Number(event.target.value) })}
          >
            {FONT_SIZES.map((size) => (
              <option key={size} value={size}>
                {size} px
              </option>
            ))}
          </NativeSelect>
          <Label htmlFor="editor-tab-size">Tab size</Label>
          <NativeSelect
            id="editor-tab-size"
            value={settings.tabSize}
            onChange={(event) => setSettings({ tabSize: Number(event.target.value) })}
          >
            {[2, 4, 8].map((size) => (
              <option key={size} value={size}>
                {size} spaces
              </option>
            ))}
          </NativeSelect>
          <Label htmlFor="editor-word-wrap">Word wrap</Label>
          <input
            id="editor-word-wrap"
            type="checkbox"
            className="size-4"
            checked={settings.wordWrap}
            onChange={(event) => setSettings({ wordWrap: event.target.checked })}
          />
          <Label htmlFor="editor-minimap">Minimap</Label>
          <input
            id="editor-minimap"
            type="checkbox"
            className="size-4"
            checked={settings.minimap}
            onChange={(event) => setSettings({ minimap: event.target.checked })}
          />
          <Label htmlFor="editor-auto-refresh">Refresh the preview on every edit</Label>
          <input
            id="editor-auto-refresh"
            type="checkbox"
            className="size-4"
            checked={settings.autoRefresh}
            onChange={(event) => setSettings({ autoRefresh: event.target.checked })}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};
