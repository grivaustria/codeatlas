import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { MarkdownView } from '@/components/shared/markdown-view';
import { TextareaField } from '@/components/shared/textarea-field';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { DOC_SECTIONS } from '@/constants/doc-sections';
import type { ContentValues } from './content-schema';

/** Markdown editor with a live, sanitized preview, one section at a time (FR-DOC-01/02). */
export const DocsSection = ({ initialSection = 'overview' }: { initialSection?: string }) => {
  const {
    register,
    watch,
    formState: { errors },
  } = useFormContext<ContentValues>();
  const docs = watch('docs');
  const start = Math.max(
    0,
    DOC_SECTIONS.findIndex((s) => s.id === initialSection)
  );
  const [index, setIndex] = useState(start);
  const markdown = docs[index]?.markdown ?? '';

  return (
    <section aria-labelledby="docs-heading" className="flex flex-col gap-3">
      <h2 id="docs-heading" className="font-semibold">
        Documentation
      </h2>
      <div className="flex max-w-sm flex-col gap-1.5">
        <Label htmlFor="doc-section">Section</Label>
        <NativeSelect
          id="doc-section"
          value={index}
          onChange={(e) => setIndex(Number(e.target.value))}
        >
          {DOC_SECTIONS.map((s, i) => (
            <option key={s.id} value={i}>
              {docs[i]?.markdown.trim() ? '● ' : ''}
              {s.label}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <TextareaField
          key={DOC_SECTIONS[index].id}
          id={`doc-${DOC_SECTIONS[index].id}`}
          label={`${DOC_SECTIONS[index].label} (Markdown)`}
          rows={18}
          className="font-mono text-xs"
          error={errors.docs?.[index]?.markdown}
          {...register(`docs.${index}.markdown`)}
        />
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-medium" id="doc-preview-label">
            Preview
          </p>
          <div aria-labelledby="doc-preview-label" className="min-h-40 rounded-md border p-3">
            {markdown.trim() ? (
              <MarkdownView markdown={markdown} />
            ) : (
              <p className="text-muted-foreground text-sm">Nothing to preview yet.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
