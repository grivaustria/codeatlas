import { FileCode2 } from 'lucide-react';
import { useState } from 'react';
import type { VersionFile } from '@/api/versions';
import { CodeBlock } from '@/components/shared/code-block';
import { EmptyState } from '@/components/shared/state-views';
import { cn } from '@/utils/cn';

const formatSize = (bytes: number) => {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
};

/** File list plus the selected file, read-only and highlighted (FR-LIB-03, FR-LIB-07). */
export const SourceTab = ({ files, emptyTitle }: { files: VersionFile[]; emptyTitle: string }) => {
  const [selected, setSelected] = useState(files[0]?.path);
  const file = files.find((f) => f.path === selected) ?? files[0];

  if (!file) return <EmptyState title={emptyTitle} />;

  return (
    <div className="grid gap-4 md:grid-cols-[14rem_1fr]">
      <ul aria-label="Files" className="flex flex-col gap-0.5">
        {files.map((f) => (
          <li key={f.path}>
            <button
              type="button"
              aria-current={f.path === file.path ? 'true' : undefined}
              onClick={() => setSelected(f.path)}
              className={cn(
                'focus-visible:ring-ring/50 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left font-mono text-xs outline-none focus-visible:ring-[3px]',
                f.path === file.path ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60'
              )}
            >
              <FileCode2 className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{f.path}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="flex min-w-0 flex-col gap-1">
        <CodeBlock code={file.content} language={file.language} title={file.path} />
        <p className="text-muted-foreground text-xs">
          {file.language} · {formatSize(file.sizeBytes)} ·{' '}
          <span className="font-mono">sha256 {file.sha256.slice(0, 12)}…</span>
        </p>
      </div>
    </div>
  );
};
