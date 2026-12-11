import { useCallback, type KeyboardEvent } from 'react';
import type { ShortcutHandlers } from './editor-surface';

const combo = (event: KeyboardEvent): string => {
  const mod = event.ctrlKey || event.metaKey ? 'Mod+' : '';
  const shift = event.shiftKey ? 'Shift+' : '';
  return `${mod}${shift}${event.key.length === 1 ? event.key.toUpperCase() : event.key}`;
};

/**
 * Editor shortcuts while focus is anywhere inside the editor (FR-EDIT-03). Monaco forwards the same
 * keys itself when it has focus. Ctrl+Enter runs the preview; Ctrl+Shift+S creates a version.
 */
export const useEditorShortcuts = (handlers: ShortcutHandlers) => {
  return useCallback(
    (event: KeyboardEvent) => {
      const actions: Record<string, () => void> = {
        'Mod+S': handlers.save,
        'Mod+Shift+F': handlers.format,
        'Mod+P': handlers.quickOpen,
        'Mod+Enter': handlers.run,
        'Mod+Shift+S': handlers.createVersion,
      };
      const action = actions[combo(event)];
      if (action) {
        event.preventDefault();
        action();
      }
    },
    [handlers]
  );
};
