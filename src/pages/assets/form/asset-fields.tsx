import type { ComponentProps } from 'react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { AssetType, Category, License, Technology } from '@/api/classification';
import { FormField } from '@/components/shared/form-field';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import type { AssetValues } from './asset-schema';
import { LicenseFields } from './license-fields';

export type AssetFieldOptions = {
  types: AssetType[];
  categories: Category[];
  technologies: Technology[];
  licenses: License[];
};

type SelectFieldProps = ComponentProps<typeof NativeSelect> & {
  id: string;
  label: string;
  error?: string;
};

const SelectField = ({ id, label, error, children, ...select }: SelectFieldProps) => {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <NativeSelect
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...select}
      >
        {children}
      </NativeSelect>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-destructive text-xs">
          {error}
        </p>
      ) : null}
    </div>
  );
};

type AssetFieldsProps = {
  register: UseFormRegister<AssetValues>;
  errors: FieldErrors<AssetValues>;
  options: AssetFieldOptions;
};

/** Name, summary, type, technology, category, visibility and licence: shared by Register and Promote (D-36). */
export const AssetFields = ({ register, errors, options }: AssetFieldsProps) => {
  return (
    <>
      <FormField id="name" label="Name" error={errors.name} {...register('name')} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="summary">Summary</Label>
        <Textarea
          id="summary"
          aria-invalid={errors.summary ? true : undefined}
          aria-describedby={errors.summary ? 'summary-error' : undefined}
          {...register('summary')}
        />
        {errors.summary ? (
          <p id="summary-error" role="alert" className="text-destructive text-xs">
            {errors.summary.message}
          </p>
        ) : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          id="typeCode"
          label="Type"
          error={errors.typeCode?.message}
          {...register('typeCode')}
        >
          <option value="">Choose a type…</option>
          {options.types.map((t) => (
            <option key={t.code} value={t.code}>
              {t.name}
            </option>
          ))}
        </SelectField>
        <SelectField id="technologyCode" label="Technology" {...register('technologyCode')}>
          <option value="">None</option>
          {options.technologies.map((t) => (
            <option key={t.code} value={t.code}>
              {t.name}
            </option>
          ))}
        </SelectField>
        <SelectField id="categoryUid" label="Category" {...register('categoryUid')}>
          <option value="">None</option>
          {options.categories.map((c) => (
            <option key={c.uid} value={c.uid}>
              {c.parentName ? `${c.parentName} / ${c.name}` : c.name}
            </option>
          ))}
        </SelectField>
        <SelectField id="visibility" label="Visibility" {...register('visibility')}>
          <option value="Private">Private (only you)</option>
          <option value="Public">Public (anyone can read)</option>
        </SelectField>
      </div>
      <LicenseFields
        licenses={options.licenses}
        fields={{
          licenseCode: register('licenseCode'),
          copyrightHolder: register('copyrightHolder'),
          copyrightYear: register('copyrightYear'),
        }}
        errors={{
          licenseCode: errors.licenseCode?.message,
          copyrightHolder: errors.copyrightHolder?.message,
          copyrightYear: errors.copyrightYear?.message,
        }}
      />
    </>
  );
};
