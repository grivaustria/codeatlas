import type { UseFormRegisterReturn } from 'react-hook-form';
import type { License } from '@/api/classification';
import { FormField } from '@/components/shared/form-field';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';

type LicenseFieldsProps = {
  /** Prefix for element ids, so several sets can share a page (the import list). */
  idPrefix?: string;
  licenses: License[];
  fields: {
    licenseCode: UseFormRegisterReturn;
    copyrightHolder: UseFormRegisterReturn;
    copyrightYear: UseFormRegisterReturn;
  };
  errors?: { licenseCode?: string; copyrightHolder?: string; copyrightYear?: string };
};

/**
 * Licence and copyright notice for an asset (legal programme Phase 3). Shared by Register / Edit, Promote and
 * Import. Nothing is preselected: the owner chooses; Public needs all three (the server enforces it too).
 */
export const LicenseFields = ({ idPrefix = '', licenses, fields, errors }: LicenseFieldsProps) => {
  const id = (name: string) => `${idPrefix}${name}`;
  const licenseError = errors?.licenseCode;
  // FormField links its own hint and error; the shared "required for Public" hint is added to each field.
  const describedBy = (name: string, error?: string, hint = false) =>
    [id('license-hint'), hint ? `${id(name)}-hint` : null, error ? `${id(name)}-error` : null]
      .filter(Boolean)
      .join(' ');
  return (
    <fieldset className="flex flex-col gap-3 rounded-lg border p-4">
      <legend className="px-1 text-sm font-medium">
        Licence and copyright{' '}
        <span className="text-muted-foreground font-normal">(all three required for Public)</span>
      </legend>
      <p id={id('license-hint')} className="text-muted-foreground text-xs">
        Required to make the asset Public. Nothing is chosen for you: pick the licence you want to
        grant, or All rights reserved.
      </p>
      {licenses.length === 0 ? (
        <p role="status" className="text-muted-foreground text-xs">
          No licences are available, so this asset can only be saved as Private for now.
        </p>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id('licenseCode')}>Licence</Label>
        <NativeSelect
          id={id('licenseCode')}
          aria-invalid={licenseError ? true : undefined}
          aria-describedby={
            [id('license-hint'), licenseError ? `${id('licenseCode')}-error` : null]
              .filter(Boolean)
              .join(' ') || undefined
          }
          {...fields.licenseCode}
        >
          <option value="">Not chosen yet</option>
          {licenses.map((l) => (
            <option key={l.code} value={l.code}>
              {l.name}
            </option>
          ))}
        </NativeSelect>
        {licenseError ? (
          <p id={`${id('licenseCode')}-error`} role="alert" className="text-destructive text-xs">
            {licenseError}
          </p>
        ) : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <FormField
          id={id('copyrightHolder')}
          label="Copyright holder"
          autoComplete="off"
          aria-describedby={describedBy('copyrightHolder', errors?.copyrightHolder)}
          error={
            errors?.copyrightHolder
              ? { type: 'custom', message: errors.copyrightHolder }
              : undefined
          }
          {...fields.copyrightHolder}
        />
        <FormField
          id={id('copyrightYear')}
          label="Year"
          inputMode="numeric"
          maxLength={4}
          hint={`Four digits, e.g. ${new Date().getFullYear()}.`}
          aria-describedby={describedBy('copyrightYear', errors?.copyrightYear, true)}
          error={
            errors?.copyrightYear ? { type: 'custom', message: errors.copyrightYear } : undefined
          }
          {...fields.copyrightYear}
        />
      </div>
    </fieldset>
  );
};
