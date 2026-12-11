import type { ReactNode } from 'react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { ImportCandidate } from '@/api/import-export';
import { FormField } from '@/components/shared/form-field';
import { TextareaField } from '@/components/shared/textarea-field';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import type { AssetFieldOptions } from '@/pages/assets/form/asset-fields';
import { LicenseFields } from '@/pages/assets/form/license-fields';
import type { ImportValues } from './import-schema';

type SelectProps = { id: string; label: string; error?: string; children: ReactNode };

const Select = ({
  id,
  label,
  error,
  children,
  ...field
}: SelectProps & Record<string, unknown>) => {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <NativeSelect
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...field}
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

const Notes = ({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: 'warn' | 'error';
}) => {
  if (items.length === 0) return null;
  return (
    <div role={tone === 'error' ? 'alert' : undefined}>
      <p className="text-sm font-medium">{title}</p>
      <ul
        className={`list-disc pl-5 text-sm ${tone === 'error' ? 'text-destructive' : 'text-muted-foreground'}`}
      >
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
};

const formatSize = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;

type CandidateCardProps = {
  index: number;
  candidate: ImportCandidate;
  included: boolean;
  register: UseFormRegister<ImportValues>;
  errors: FieldErrors<ImportValues>;
  options: AssetFieldOptions;
};

/**
 * One asset the upload would create (D-44): include it or not, adjust its metadata, and see its files, warnings
 * and errors. File content is never shown or run here, only paths and sizes.
 */
export const CandidateCard = (props: CandidateCardProps) => {
  const { index, candidate, included, register, errors, options } = props;
  const id = (field: string) => `item-${index}-${field}`;
  const fieldErrors = errors.items?.[index];
  const blocked = candidate.errors.length > 0;
  const content = [
    `${candidate.files.length} file${candidate.files.length === 1 ? '' : 's'}`,
    candidate.docSections.length ? `docs: ${candidate.docSections.join(', ')}` : null,
    candidate.exampleCount ? `${candidate.exampleCount} examples` : null,
    candidate.dependencyCount ? `${candidate.dependencyCount} dependencies` : null,
    candidate.propertyCount ? `${candidate.propertyCount} properties` : null,
  ].filter(Boolean);

  return (
    <Card aria-labelledby={id('title')}>
      <CardHeader className="flex flex-row flex-wrap items-center gap-3">
        <input
          id={id('include')}
          type="checkbox"
          className="size-4"
          disabled={blocked}
          aria-label={`Import ${candidate.name}`}
          {...register(`items.${index}.include`)}
        />
        <CardTitle id={id('title')} className="text-base">
          {candidate.name}
        </CardTitle>
        <span className="text-muted-foreground font-mono text-xs">{candidate.suggestedSlug}</span>
        {blocked ? (
          <Badge variant="outline" className="text-destructive">
            Cannot import
          </Badge>
        ) : null}
        {candidate.tags.map((tag) => (
          <Badge key={tag} variant="muted">
            {tag}
          </Badge>
        ))}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-muted-foreground text-sm">{content.join(' · ')}</p>
        <Notes title="Errors" items={candidate.errors} tone="error" />
        <Notes title="Warnings" items={candidate.warnings} tone="warn" />
        {included ? (
          <div className="flex flex-col gap-4">
            <FormField
              id={id('name')}
              label="Name"
              error={fieldErrors?.name}
              {...register(`items.${index}.name`)}
            />
            <TextareaField
              id={id('summary')}
              label="Summary"
              error={fieldErrors?.summary}
              {...register(`items.${index}.summary`)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                id={id('type')}
                label="Type"
                error={fieldErrors?.typeCode?.message}
                {...register(`items.${index}.typeCode`)}
              >
                <option value="">Choose a type…</option>
                {options.types.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.name}
                  </option>
                ))}
              </Select>
              <Select
                id={id('technology')}
                label="Technology"
                {...register(`items.${index}.technologyCode`)}
              >
                <option value="">None</option>
                {options.technologies.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.name}
                  </option>
                ))}
              </Select>
              <Select
                id={id('category')}
                label="Category"
                {...register(`items.${index}.categoryUid`)}
              >
                <option value="">None</option>
                {options.categories.map((c) => (
                  <option key={c.uid} value={c.uid}>
                    {c.parentName ? `${c.parentName} / ${c.name}` : c.name}
                  </option>
                ))}
              </Select>
              <Select
                id={id('visibility')}
                label="Visibility"
                {...register(`items.${index}.visibility`)}
              >
                <option value="Private">Private (only you)</option>
                <option value="Public">Public (anyone can read)</option>
              </Select>
            </div>
            <LicenseFields
              idPrefix={id('')}
              licenses={options.licenses}
              fields={{
                licenseCode: register(`items.${index}.licenseCode`),
                copyrightHolder: register(`items.${index}.copyrightHolder`),
                copyrightYear: register(`items.${index}.copyrightYear`),
              }}
              errors={{
                licenseCode: fieldErrors?.licenseCode?.message,
                copyrightHolder: fieldErrors?.copyrightHolder?.message,
                copyrightYear: fieldErrors?.copyrightYear?.message,
              }}
            />
          </div>
        ) : null}
        {candidate.files.length > 0 ? (
          <details>
            <summary className="cursor-pointer text-sm">Files</summary>
            <ul className="mt-2 flex flex-col gap-1 font-mono text-xs">
              {candidate.files.map((file) => (
                <li key={file.path} className="flex justify-between gap-4">
                  <span className="break-all">{file.path}</span>
                  <span className="text-muted-foreground shrink-0">
                    {formatSize(file.sizeBytes)}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </CardContent>
    </Card>
  );
};
