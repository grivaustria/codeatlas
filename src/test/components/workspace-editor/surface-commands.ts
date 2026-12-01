import { vi } from 'vitest';
import type { EditorCommands } from '@/components/workspace-editor/editor-surface';

/** Commands the plain test surface hands to the toolbar; tests assert on them. */
export const surfaceCommands: EditorCommands = {
  format: vi.fn(),
  undo: vi.fn(),
  redo: vi.fn(),
  find: vi.fn(),
  reveal: vi.fn(),
};
