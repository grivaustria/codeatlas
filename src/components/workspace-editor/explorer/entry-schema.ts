import { z } from 'zod';
import { NAME_PATTERN, pathProblem } from '@/utils/asset-path';
import { joinPath, pathTaken } from '@/utils/workspace-tree';

export type EntryMode = 'file' | 'folder' | 'rename';

export type EntryContext = {
  /** The folder the new entry goes into, or the renamed entry's folder ('' = root). */
  folder: string;
  /** The path being renamed. */
  current?: string;
  files: readonly string[];
  folders: readonly string[];
};

/** One file or folder name, checked against the server's path rules and the existing tree. */
export const entrySchema = ({ folder, current, files, folders }: EntryContext) => {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, 'Enter a name.')
      .superRefine((name, ctx) => {
        if (name === '.' || name === '..' || !NAME_PATTERN.test(name)) {
          ctx.addIssue({
            code: 'custom',
            message: "Use only letters, digits, '.', '_', '-' and '@'.",
          });
          return;
        }
        const path = joinPath(folder, name);
        const problem = pathProblem(path);
        if (problem) {
          ctx.addIssue({ code: 'custom', message: problem });
          return;
        }
        const others = current ? files.filter((f) => f !== current) : files;
        const otherFolders = current ? folders.filter((f) => f !== current) : folders;
        if (path.toLowerCase() !== current?.toLowerCase() && pathTaken(path, others, otherFolders))
          ctx.addIssue({ code: 'custom', message: 'A file or folder with this name exists.' });
      }),
  });
};

export type EntryValues = { name: string };
