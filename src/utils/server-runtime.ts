import type { RunRuntime } from '@/api/runs';

const WEB = ['.tsx', '.ts', '.jsx', '.js', '.mjs', '.cjs', '.html', '.css'];
const SERVER: [string, RunRuntime][] = [
  ['.cs', 'dotnet'],
  ['.py', 'python'],
  ['.sql', 'sql'],
];

const extension = (path: string) => {
  const dot = path.lastIndexOf('.');
  return dot < 0 || dot < path.lastIndexOf('/') ? '' : path.slice(dot).toLowerCase();
};

/**
 * The server runtime for these files (mirrors `RuntimeCatalog.Infer`, D-49): one of C#, Python or SQL and no web
 * files. Null means Run belongs to the browser preview. The server decides again; this only picks the target.
 */
export const serverRuntime = (paths: readonly string[]): RunRuntime | null => {
  const extensions = paths.map(extension);
  if (extensions.some((e) => WEB.includes(e))) return null;
  const found = SERVER.filter(([ext]) => extensions.includes(ext)).map(([, runtime]) => runtime);
  return found.length === 1 ? found[0] : null;
};

export const RUNTIME_LABELS: Record<RunRuntime, string> = {
  dotnet: 'C#',
  python: 'Python',
  sql: 'SQL (SQLite)',
};
