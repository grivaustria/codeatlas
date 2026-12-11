import { Plus, Trash2 } from 'lucide-react';
import { useFieldArray, useFormContext } from 'react-hook-form';
import { FormField } from '@/components/shared/form-field';
import { TextareaField } from '@/components/shared/textarea-field';
import { Button } from '@/components/ui/button';
import { MAX_EXAMPLES, type ContentValues } from './content-schema';

/** Usage examples; helpers can add input/output JSON (shown as data, never evaluated). */
export const ExamplesSection = () => {
  const {
    register,
    formState: { errors },
  } = useFormContext<ContentValues>();
  const { fields, append, remove } = useFieldArray<ContentValues>({ name: 'examples' });

  return (
    <section aria-labelledby="examples-heading" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 id="examples-heading" className="font-semibold">
          Examples
        </h2>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={fields.length >= MAX_EXAMPLES}
          onClick={() =>
            append({
              title: '',
              description: '',
              sampleCode: '',
              inputJson: '',
              expectedOutputJson: '',
            })
          }
        >
          <Plus aria-hidden /> Add example
        </Button>
      </div>
      {fields.length === 0 ? (
        <p className="text-muted-foreground text-sm">No examples yet.</p>
      ) : null}
      <ol className="flex flex-col gap-4">
        {fields.map((field, i) => {
          const error = errors.examples?.[i];
          return (
            <li key={field.id} className="flex flex-col gap-3 rounded-lg border p-3">
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <FormField
                    id={`example-${i}-title`}
                    label={`Example ${i + 1} title`}
                    error={error?.title}
                    {...register(`examples.${i}.title`)}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  aria-label={`Remove example ${i + 1}`}
                  onClick={() => remove(i)}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
              <FormField
                id={`example-${i}-description`}
                label="Description"
                error={error?.description}
                {...register(`examples.${i}.description`)}
              />
              <TextareaField
                id={`example-${i}-code`}
                label="Code"
                rows={5}
                spellCheck={false}
                className="font-mono text-xs"
                error={error?.sampleCode}
                {...register(`examples.${i}.sampleCode`)}
              />
              <div className="grid gap-3 md:grid-cols-2">
                <TextareaField
                  id={`example-${i}-input`}
                  label="Input (JSON, optional)"
                  rows={3}
                  spellCheck={false}
                  className="font-mono text-xs"
                  error={error?.inputJson}
                  {...register(`examples.${i}.inputJson`)}
                />
                <TextareaField
                  id={`example-${i}-output`}
                  label="Expected output (JSON, optional)"
                  rows={3}
                  spellCheck={false}
                  className="font-mono text-xs"
                  error={error?.expectedOutputJson}
                  {...register(`examples.${i}.expectedOutputJson`)}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
};
