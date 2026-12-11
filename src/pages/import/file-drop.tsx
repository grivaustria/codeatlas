import { Upload } from 'lucide-react';
import { useState, type DragEvent } from 'react';
import { cn } from '@/utils/cn';

const ACCEPT =
  '.zip,.json,.ts,.tsx,.js,.jsx,.mjs,.cjs,.css,.scss,.html,.md,.cs,.sql,.py,.sh,.ps1,.yml,.yaml,.xml,.txt';

type FileDropProps = {
  files: File[];
  onFiles: (files: File[]) => void;
  disabled?: boolean;
};

/**
 * Pick or drop the upload (FR-IO-01): one ZIP, one `codeatlas.json`, or source files. The browser only collects
 * them; the server checks every limit (D-45). Nothing is read or run here.
 */
export const FileDrop = ({ files, onFiles, disabled }: FileDropProps) => {
  const [over, setOver] = useState(false);

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setOver(false);
    if (disabled) return;
    onFiles(Array.from(event.dataTransfer.files));
  };

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor="import-files"
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={cn(
          'border-border focus-within:ring-ring flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-8 text-center focus-within:ring-2',
          over && 'border-primary bg-muted'
        )}
      >
        <Upload aria-hidden className="text-muted-foreground size-6" />
        <span className="font-medium">Choose files or drop them here</span>
        <span className="text-muted-foreground text-sm">
          A ZIP (up to 10 MB), a codeatlas.json, or up to 50 source files
        </span>
        <input
          id="import-files"
          type="file"
          multiple
          accept={ACCEPT}
          disabled={disabled}
          className="sr-only"
          onChange={(event) => onFiles(Array.from(event.target.files ?? []))}
        />
      </label>
      {files.length > 0 ? (
        <ul aria-label="Chosen files" className="text-muted-foreground text-sm">
          {files.map((file) => (
            <li key={`${file.name}-${file.size}`}>{file.name}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
};
