import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useState, type ComponentProps } from 'react';
import { useForm } from 'react-hook-form';
import { useAsset, useSaveAsset, useSetAssetTags } from '@/api/assets';
import type { Asset } from '@/api/assets';
import { useReferenceOptions } from '@/api/classification';
import type { AssetType, Category, Technology } from '@/api/classification';
import { useSaveTag, useTagOptions } from '@/api/tags';
import type { Tag } from '@/api/tags';
import { FormField } from '@/components/shared/form-field';
import { ErrorState, LoadingState } from '@/components/shared/state-views';
import { TagPicker } from '@/components/shared/tag-picker';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { assetSchema, type AssetValues } from './asset-schema';

/** Create (no slug) or edit (slug) an asset's metadata. */
export function AssetFormPage({ slug, typeCode }: { slug?: string; typeCode?: string }) {
  const existing = useAsset(slug);
  const types = useReferenceOptions('assetTypes');
  const categories = useReferenceOptions('categories');
  const technologies = useReferenceOptions('technologies');
  const tags = useTagOptions();
  // The selects are uncontrolled: render the form only once every option list is loaded, so the
  // default values find their options.
  const queries = [types, categories, technologies, tags, ...(slug ? [existing] : [])];
  const failed = queries.find((q) => q.isError);
  if (failed) return <ErrorState error={failed.error} onRetry={() => failed.refetch()} />;
  if (queries.some((q) => q.isPending)) return <LoadingState />;
  return (
    <AssetForm
      asset={slug ? existing.data : undefined}
      defaultType={typeCode}
      options={{
        types: types.data!.items,
        categories: categories.data!.items,
        technologies: technologies.data!.items,
        tags: tags.data!.items,
      }}
    />
  );
}

type Options = {
  types: AssetType[];
  categories: Category[];
  technologies: Technology[];
  tags: Tag[];
};

function AssetForm({
  asset,
  defaultType,
  options,
}: {
  asset?: Asset;
  defaultType?: string;
  options: Options;
}) {
  const navigate = useNavigate();
  const save = useSaveAsset();
  const saveTags = useSetAssetTags();
  const createTag = useSaveTag();
  const initialTags = options.tags
    .filter((t) => asset?.tags.some((r) => r.slug === t.slug))
    .map((t) => t.uid);
  const [tagUids, setTagUids] = useState<string[]>(initialTags);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AssetValues>({
    resolver: zodResolver(assetSchema),
    defaultValues: {
      name: asset?.name ?? '',
      summary: asset?.summary ?? '',
      typeCode: asset?.type.code ?? defaultType ?? '',
      categoryUid: asset?.category?.uid ?? '',
      technologyCode: asset?.technology?.code ?? '',
      visibility: asset?.visibility ?? 'Private',
    },
  });

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      {
        uid: asset?.uid,
        input: {
          ...values,
          categoryUid: values.categoryUid || null,
          technologyCode: values.technologyCode || null,
        },
      },
      {
        onSuccess: async (saved) => {
          const changed =
            tagUids.length !== initialTags.length || tagUids.some((u) => !initialTags.includes(u));
          // Tags are metadata saved separately; a failure shows below and keeps the user here.
          if (changed) {
            const ok = await saveTags
              .mutateAsync({ uid: saved.uid, tagUids })
              .then(() => true)
              .catch(() => false);
            if (!ok) return;
          }
          navigate({ to: '/assets/$slug', params: { slug: saved.slug } });
        },
      }
    )
  );

  return (
    <form noValidate onSubmit={onSubmit} className="flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-semibold">
        {asset ? `Edit ${asset.name}` : 'Register an asset'}
      </h1>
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
      <TagPicker
        id="tags"
        label="Tags"
        options={options.tags}
        value={tagUids}
        onChange={setTagUids}
        onCreate={(name) => createTag.mutateAsync({ input: { name } })}
      />
      {save.isError ? <ErrorState error={save.error} /> : null}
      {saveTags.isError ? <ErrorState error={saveTags.error} /> : null}
      {createTag.isError ? <ErrorState error={createTag.error} /> : null}
      <div className="flex gap-2">
        <Button type="submit" disabled={save.isPending || saveTags.isPending}>
          {save.isPending ? 'Saving…' : asset ? 'Save changes' : 'Register'}
        </Button>
        <Button type="button" variant="outline" onClick={() => window.history.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

type SelectFieldProps = ComponentProps<typeof NativeSelect> & {
  id: string;
  label: string;
  error?: string;
};

function SelectField({ id, label, error, children, ...select }: SelectFieldProps) {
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
}
