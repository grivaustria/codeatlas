import { FileCode2, FilePlus2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useFieldArray, useFormContext } from 'react-hook-form';
import { FormField } from '@/components/shared/form-field';
import { TextareaField } from '@/components/shared/textarea-field';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { cn } from '@/utils/cn';
import { MAX_FILES, type ContentValues } from './content-schema';

const LANGUAGES = [
  'typescript',
  'javascript',
  'css',
  'scss',
  'html',
  'json',
  'markdown',
  'csharp',
  'sql',
  'python',
  'yaml',
  'plaintext',
];

/** Files of the asset: add, rename, remove, edit as plain text (Monaco replaces the textarea in Phase 3). */
export function FilesSection() {
  const {
    register,
    watch,
    formState: { errors },
  } = useFormContext<ContentValues>();
  const { fields, append, remove } = useFieldArray<ContentValues>({ name: 'files' });
  const [selected, setSelected] = useState(0);
  const files = watch('files');
  const index = Math.min(selected, fields.length - 1);

  const add = () => {
    append({ path: `src/new-file-${fields.length + 1}.ts`, language: '', content: '' });
    setSelected(fields.length);
  };

  return (
    <section aria-labelledby="files-heading" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 id="files-heading" className="font-semibold">
          Files
        </h2>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={add}
          disabled={fields.length >= MAX_FILES}
        >
          <FilePlus2 aria-hidden /> Add file
        </Button>
      </div>
      {errors.files?.root?.message ? (
        <p role="alert" className="text-destructive text-xs">
          {errors.files.root.message}
        </p>
      ) : null}
      {fields.length === 0 ? (
        <p className="text-muted-foreground text-sm">No files yet. Add the first one.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-[14rem_1fr]">
          <ul aria-label="Files" className="flex flex-col gap-0.5">
            {fields.map((field, i) => (
              <li key={field.id}>
                <button
                  type="button"
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => setSelected(i)}
                  className={cn(
                    'focus-visible:ring-ring/50 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left font-mono text-xs outline-none focus-visible:ring-[3px]',
                    i === index ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60',
                    errors.files?.[i] ? 'text-destructive' : null
                  )}
                >
                  <FileCode2 className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">{files[i]?.path || '(no path)'}</span>
                </button>
              </li>
            ))}
          </ul>
          <div key={fields[index].id} className="flex min-w-0 flex-col gap-3">
            <div className="grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
              <FormField
                id={`file-${index}-path`}
                label="Path"
                className="font-mono"
                error={errors.files?.[index]?.path}
                {...register(`files.${index}.path`)}
              />
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`file-${index}-language`}>Language</Label>
                <NativeSelect
                  id={`file-${index}-language`}
                  {...register(`files.${index}.language`)}
                >
                  <option value="">From the extension</option>
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <Button
                type="button"
                variant="outline"
                aria-label={`Remove ${files[index]?.path || 'file'}`}
                onClick={() => {
                  remove(index);
                  setSelected(Math.max(0, index - 1));
                }}
              >
                <Trash2 aria-hidden />
              </Button>
            </div>
            <TextareaField
              id={`file-${index}-content`}
              label="Content"
              rows={20}
              spellCheck={false}
              className="font-mono text-xs"
              error={errors.files?.[index]?.content}
              {...register(`files.${index}.content`)}
            />
          </div>
        </div>
      )}
    </section>
  );
}
