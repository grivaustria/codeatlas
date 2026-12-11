import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAsset, useSaveAsset, useSetAssetTags } from '@/api/assets';
import type { Asset } from '@/api/assets';
import { useLicenseOptions, useReferenceOptions } from '@/api/classification';
import type { AssetType, Category, License, Technology } from '@/api/classification';
import { useSaveTag, useTagOptions } from '@/api/tags';
import type { Tag } from '@/api/tags';
import { ErrorState, LoadingState } from '@/components/shared/state-views';
import { TagPicker } from '@/components/shared/tag-picker';
import { Button } from '@/components/ui/button';
import { AssetFields } from './asset-fields';
import { assetSchema, licenseDefaults, toAssetInput, type AssetValues } from './asset-schema';

/** Create (no slug) or edit (slug) an asset's metadata. */
export const AssetFormPage = ({ slug, typeCode }: { slug?: string; typeCode?: string }) => {
  const existing = useAsset(slug);
  const types = useReferenceOptions('assetTypes');
  const categories = useReferenceOptions('categories');
  const technologies = useReferenceOptions('technologies');
  const licenses = useLicenseOptions();
  const tags = useTagOptions();
  // The selects are uncontrolled: render the form only once every option list is loaded, so the
  // default values find their options.
  const queries = [types, categories, technologies, licenses, tags, ...(slug ? [existing] : [])];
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
        licenses: licenses.data!.items,
        tags: tags.data!.items,
      }}
    />
  );
};

type Options = {
  types: AssetType[];
  categories: Category[];
  technologies: Technology[];
  licenses: License[];
  tags: Tag[];
};

const AssetForm = ({
  asset,
  defaultType,
  options,
}: {
  asset?: Asset;
  defaultType?: string;
  options: Options;
}) => {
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
      ...licenseDefaults(asset),
    },
  });

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      {
        uid: asset?.uid,
        input: toAssetInput(values),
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
      <AssetFields register={register} errors={errors} options={options} />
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
};
