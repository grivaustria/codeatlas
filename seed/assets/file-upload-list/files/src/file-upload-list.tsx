import { FileUp, X } from 'lucide-react';
import { useId, useState, type DragEvent } from 'react';
import { formatFileSize } from './file-format';

type FileUploadListProps = {
  label: string;
  /** e.g. ['.pdf', '.png', '.jpg'] */
  accept: string[];
  maxBytes: number;
  maxFiles?: number;
  files: File[];
  onChange: (files: File[]) => void;
};

function extensionOf(name: string) {
  const dot = name.lastIndexOf('.');
  return dot < 0 ? '' : name.slice(dot).toLowerCase();
}

/** Client checks are for quick feedback only: the server must check type, size and content again. */
export function FileUploadList({ label, accept, maxBytes, maxFiles = 10, files, onChange }: FileUploadListProps) {
  const id = useId();
  const [rejected, setRejected] = useState<string[]>([]);
  const [over, setOver] = useState(false);

  const add = (incoming: File[]) => {
    const problems: string[] = [];
    const ok = incoming.filter((f) => {
      if (!accept.includes(extensionOf(f.name))) problems.push(`${f.name}: use ${accept.join(', ')}.`);
      else if (f.size > maxBytes) problems.push(`${f.name}: larger than ${formatFileSize(maxBytes)}.`);
      else return true;
      return false;
    });
    const room = Math.max(0, maxFiles - files.length);
    if (ok.length > room) problems.push(`Only ${maxFiles} files allowed.`);
    setRejected(problems);
    onChange([...files, ...ok.slice(0, room)]);
  };

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    add(Array.from(e.dataTransfer.files));
  };

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}
        className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed p-6 text-center text-sm ${over ? 'border-ring bg-accent' : ''}`}>
        <FileUp aria-hidden className="size-6 text-muted-foreground" />
        <span className="font-medium">{label}</span>
        <span className="text-xs text-muted-foreground">{accept.join(', ')} · up to {formatFileSize(maxBytes)} each</span>
        <input id={id} type="file" multiple accept={accept.join(',')} className="sr-only" onChange={(e) => { add(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
      </label>
      {rejected.length > 0 ? (
        <ul role="alert" className="list-disc pl-5 text-xs text-destructive">{rejected.map((r) => <li key={r}>{r}</li>)}</ul>
      ) : null}
      {files.length > 0 ? (
        <ul className="divide-y rounded-md border text-sm">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-2 px-3 py-2">
              <span className="flex-1 truncate">{f.name}</span>
              <span className="text-xs text-muted-foreground">{formatFileSize(f.size)}</span>
              <button type="button" aria-label={`Remove ${f.name}`} className="rounded p-1 hover:bg-accent" onClick={() => onChange(files.filter((_, j) => j !== i))}>
                <X aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
