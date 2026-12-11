import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useFieldArray, useFormContext } from 'react-hook-form';
import { useAssets } from '@/api/assets';
import { FormField } from '@/components/shared/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { MIN_SEARCH_LENGTH } from '@/constants/search';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { MAX_DEPENDENCIES, type ContentValues } from './content-schema';

/** npm / NuGet packages and other assets this version needs. */
export const DependenciesSection = ({ assetUid }: { assetUid: string }) => {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<ContentValues>();
  const { fields, append, remove } = useFieldArray<ContentValues>({ name: 'dependencies' });
  const rows = watch('dependencies');

  return (
    <section aria-labelledby="dependencies-heading" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 id="dependencies-heading" className="font-semibold">
          Dependencies
        </h2>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={fields.length >= MAX_DEPENDENCIES}
          onClick={() =>
            append({
              kind: 'npm',
              packageName: '',
              versionRange: '',
              dependsOnAssetUid: '',
              assetLabel: '',
            })
          }
        >
          <Plus aria-hidden /> Add dependency
        </Button>
      </div>
      {fields.length === 0 ? (
        <p className="text-muted-foreground text-sm">No dependencies.</p>
      ) : null}
      <ul className="flex flex-col gap-3">
        {fields.map((field, i) => {
          const error = errors.dependencies?.[i];
          const kind = rows[i]?.kind;
          return (
            <li
              key={field.id}
              className="grid gap-3 rounded-lg border p-3 md:grid-cols-[9rem_1fr_auto] md:items-start"
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`dependency-${i}-kind`}>Kind</Label>
                <NativeSelect id={`dependency-${i}-kind`} {...register(`dependencies.${i}.kind`)}>
                  <option value="npm">npm</option>
                  <option value="nuget">NuGet</option>
                  <option value="asset">Asset</option>
                </NativeSelect>
              </div>
              {kind === 'asset' ? (
                <AssetChoice
                  id={`dependency-${i}-asset`}
                  excludeUid={assetUid}
                  label={rows[i]?.assetLabel ?? ''}
                  error={error?.dependsOnAssetUid?.message}
                  onPick={(uid, name) => {
                    setValue(`dependencies.${i}.dependsOnAssetUid`, uid, {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                    setValue(`dependencies.${i}.assetLabel`, name, { shouldDirty: true });
                  }}
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
                  <FormField
                    id={`dependency-${i}-name`}
                    label="Package"
                    className="font-mono"
                    error={error?.packageName}
                    {...register(`dependencies.${i}.packageName`)}
                  />
                  <FormField
                    id={`dependency-${i}-range`}
                    label="Version range"
                    placeholder="^1.0.0"
                    className="font-mono"
                    error={error?.versionRange}
                    {...register(`dependencies.${i}.versionRange`)}
                  />
                </div>
              )}
              <Button
                type="button"
                variant="outline"
                className="md:mt-6"
                aria-label={`Remove dependency ${i + 1}`}
                onClick={() => remove(i)}
              >
                <Trash2 aria-hidden />
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

type AssetChoiceProps = {
  id: string;
  excludeUid: string;
  /** Name of the chosen asset, if any. */
  label: string;
  error?: string;
  onPick: (uid: string, name: string) => void;
};

/** Searches assets on the server (paged, never the whole table) and picks one. */
const AssetChoice = ({ id, excludeUid, label, error, onPick }: AssetChoiceProps) => {
  const [term, setTerm] = useState('');
  const debounced = useDebouncedValue(term.trim());
  const enabled = debounced.length >= MIN_SEARCH_LENGTH;
  const found = useAssets({ search: debounced, pageSize: 10 }, enabled);
  const options = (found.data?.items ?? []).filter((a) => a.uid !== excludeUid);

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>Asset</Label>
      <p className="text-sm">
        {label ? (
          <strong>{label}</strong>
        ) : (
          <span className="text-muted-foreground">None chosen</span>
        )}
      </p>
      <Input
        id={id}
        placeholder={`Search assets… (${MIN_SEARCH_LENGTH}+ characters)`}
        value={term}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => setTerm(e.target.value)}
      />
      {enabled && options.length > 0 ? (
        <ul aria-label="Matching assets" className="flex flex-wrap gap-1.5">
          {options.map((a) => (
            <li key={a.uid}>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onPick(a.uid, a.name)}
              >
                {a.name}
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      {enabled && found.isSuccess && options.length === 0 ? (
        <p className="text-muted-foreground text-xs">No matching assets.</p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-destructive text-xs">
          {error}
        </p>
      ) : null}
    </div>
  );
};
