import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { PROPERTY_KINDS } from '@/components/configuration/property-kinds';
import { FormField } from '@/components/shared/form-field';
import { TextareaField } from '@/components/shared/textarea-field';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import type { ContentValues } from './content-schema';
import { EMPTY_PROPERTY, MAX_PROPERTIES } from './property-form';

const DEFAULT_HINTS: Record<string, string> = {
  string: 'Plain text.',
  number: 'A number.',
  boolean: 'true or false.',
  select: 'One of the options.',
  multiselect: 'Options, one per line.',
  color: 'A colour such as #3366ff.',
  object: 'A JSON object.',
  array: 'A JSON array.',
};

const KindFields = ({ index }: { index: number }) => {
  const {
    register,
    formState: { errors },
  } = useFormContext<ContentValues>();
  const kind = useWatch<ContentValues, `properties.${number}.kind`>({
    name: `properties.${index}.kind`,
  });
  const error = errors.properties?.[index];
  const id = (field: string) => `property-${index}-${field}`;

  if (kind === 'select' || kind === 'multiselect')
    return (
      <TextareaField
        id={id('options')}
        label="Options (one per line)"
        rows={3}
        error={error?.options}
        {...register(`properties.${index}.options`)}
      />
    );
  if (kind === 'number')
    return (
      <div className="grid gap-3 sm:grid-cols-3">
        <FormField
          id={id('min')}
          label="Min"
          inputMode="decimal"
          error={error?.min}
          {...register(`properties.${index}.min`)}
        />
        <FormField
          id={id('max')}
          label="Max"
          inputMode="decimal"
          error={error?.max}
          {...register(`properties.${index}.max`)}
        />
        <FormField
          id={id('step')}
          label="Step"
          inputMode="decimal"
          error={error?.step}
          {...register(`properties.${index}.step`)}
        />
      </div>
    );
  if (kind === 'string')
    return (
      <div className="flex flex-wrap items-end gap-4">
        <FormField
          id={id('max-length')}
          label="Max length"
          inputMode="numeric"
          error={error?.maxLength}
          {...register(`properties.${index}.maxLength`)}
        />
        <div className="flex items-center gap-2 pb-2">
          <input
            id={id('multiline')}
            type="checkbox"
            className="accent-primary size-4"
            {...register(`properties.${index}.multiline`)}
          />
          <Label htmlFor={id('multiline')}>Multi-line</Label>
        </div>
      </div>
    );
  if (kind === 'array')
    return (
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id('item-kind')}>Item kind</Label>
        <NativeSelect id={id('item-kind')} {...register(`properties.${index}.itemKind`)}>
          <option value="">Any</option>
          <option value="string">Text</option>
          <option value="number">Number</option>
          <option value="boolean">Yes / no</option>
        </NativeSelect>
      </div>
    );
  return null;
};

const DefaultField = ({ index }: { index: number }) => {
  const {
    register,
    formState: { errors },
  } = useFormContext<ContentValues>();
  const kind = useWatch<ContentValues, `properties.${number}.kind`>({
    name: `properties.${index}.kind`,
  });
  const multiLine = kind === 'object' || kind === 'array' || kind === 'multiselect';
  const common = {
    id: `property-${index}-default`,
    label: 'Default (optional)',
    hint: DEFAULT_HINTS[kind],
    error: errors.properties?.[index]?.defaultText,
    ...register(`properties.${index}.defaultText`),
  };
  return multiLine ? (
    <TextareaField rows={3} spellCheck={false} className="font-mono text-xs" {...common} />
  ) : (
    <FormField {...common} />
  );
};

/** The version's configurable properties (D-31, D-32); they become controls in the Preview tab. */
export const PropertiesSection = () => {
  const {
    register,
    formState: { errors },
  } = useFormContext<ContentValues>();
  const { fields, append, remove, move } = useFieldArray<ContentValues>({ name: 'properties' });

  return (
    <section aria-labelledby="properties-heading" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 id="properties-heading" className="font-semibold">
            Properties
          </h2>
          <p className="text-muted-foreground text-sm">
            Props of the preview&apos;s default export; each becomes a control in the Preview tab.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={fields.length >= MAX_PROPERTIES}
          onClick={() => append({ ...EMPTY_PROPERTY })}
        >
          <Plus aria-hidden /> Add property
        </Button>
      </div>
      {fields.length === 0 ? (
        <p className="text-muted-foreground text-sm">No properties yet.</p>
      ) : null}
      <ol className="flex flex-col gap-4">
        {fields.map((field, i) => {
          const error = errors.properties?.[i];
          return (
            <li key={field.id} className="flex flex-col gap-3 rounded-lg border p-3">
              <div className="grid items-end gap-3 md:grid-cols-[1fr_1fr_12rem_auto]">
                <FormField
                  id={`property-${i}-name`}
                  label={`Property ${i + 1} name`}
                  className="font-mono"
                  error={error?.name}
                  {...register(`properties.${i}.name`)}
                />
                <FormField
                  id={`property-${i}-label`}
                  label="Label (optional)"
                  error={error?.label}
                  {...register(`properties.${i}.label`)}
                />
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`property-${i}-kind`}>Kind</Label>
                  <NativeSelect id={`property-${i}-kind`} {...register(`properties.${i}.kind`)}>
                    {PROPERTY_KINDS.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.label}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Move property ${i + 1} up`}
                    disabled={i === 0}
                    onClick={() => move(i, i - 1)}
                  >
                    <ArrowUp aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Move property ${i + 1} down`}
                    disabled={i === fields.length - 1}
                    onClick={() => move(i, i + 1)}
                  >
                    <ArrowDown aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Remove property ${i + 1}`}
                    onClick={() => remove(i)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              </div>
              <KindFields index={i} />
              <DefaultField index={i} />
              <div className="flex items-center gap-2">
                <input
                  id={`property-${i}-required`}
                  type="checkbox"
                  className="accent-primary size-4"
                  {...register(`properties.${i}.isRequired`)}
                />
                <Label htmlFor={`property-${i}-required`}>Required</Label>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
};
