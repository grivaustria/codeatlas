import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useLicenseOptions, useReferenceOptions } from '@/api/classification';
import {
  useConfirmImport,
  usePreviewImport,
  type ImportPreview,
  type ImportResult,
} from '@/api/import-export';
import { ErrorState, LoadingState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';
import type { AssetFieldOptions } from '@/pages/assets/form/asset-fields';
import { CandidateCard } from './candidate-card';
import { FileDrop } from './file-drop';
import { importSchema, toImportChoices, toImportValues, type ImportValues } from './import-schema';

type ReviewProps = {
  files: File[];
  preview: ImportPreview;
  options: AssetFieldOptions;
  onBack: () => void;
  onDone: (result: ImportResult) => void;
};

/** Step 2: adjust or exclude each candidate, then confirm; the same files are sent again (D-43). */
const ImportReview = ({ files, preview, options, onBack, onDone }: ReviewProps) => {
  const confirm = useConfirmImport();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ImportValues>({
    resolver: zodResolver(importSchema),
    defaultValues: toImportValues(preview.candidates),
  });
  const items = useWatch({ control, name: 'items' });
  const count = items.filter((item) => item.include).length;

  const onSubmit = handleSubmit((values) =>
    confirm.mutate(
      { files, choices: toImportChoices(preview.candidates, values) },
      { onSuccess: onDone }
    )
  );

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {preview.warnings.length > 0 ? (
        <details className="text-sm">
          <summary className="cursor-pointer">
            {preview.warnings.length} skipped file{preview.warnings.length === 1 ? '' : 's'}
          </summary>
          <ul className="text-muted-foreground mt-2 list-disc pl-5">
            {preview.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </details>
      ) : null}
      {preview.candidates.map((candidate, i) => (
        <CandidateCard
          key={candidate.index}
          index={i}
          candidate={candidate}
          included={items[i]?.include ?? false}
          register={register}
          errors={errors}
          options={options}
        />
      ))}
      {confirm.isError ? <ErrorState error={confirm.error} /> : null}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Choose other files
        </Button>
        <Button type="submit" disabled={count === 0 || confirm.isPending}>
          {confirm.isPending ? 'Importing…' : `Import ${count} asset${count === 1 ? '' : 's'}`}
        </Button>
      </div>
    </form>
  );
};

const ImportDone = ({ result, onAgain }: { result: ImportResult; onAgain: () => void }) => {
  return (
    <div className="flex flex-col gap-4">
      <p role="status">
        Imported {result.assets.length} asset{result.assets.length === 1 ? '' : 's'} at version
        1.0.0.
      </p>
      <ul className="flex flex-col gap-1">
        {result.assets.map((asset) => (
          <li key={asset.uid}>
            <Link
              to="/assets/$slug"
              params={{ slug: asset.slug }}
              className="font-medium hover:underline"
            >
              {asset.name}
            </Link>
          </li>
        ))}
      </ul>
      <div>
        <Button variant="outline" onClick={onAgain}>
          Import more
        </Button>
      </div>
    </div>
  );
};

/** Import (FR-IO-01, D-43…D-45): upload → preview → adjust → confirm. Owner only. */
export const ImportPage = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<ImportResult | null>(null);
  const preview = usePreviewImport();
  const types = useReferenceOptions('assetTypes');
  const categories = useReferenceOptions('categories');
  const technologies = useReferenceOptions('technologies');
  const licenses = useLicenseOptions();
  const lists = [types, categories, technologies, licenses];
  const failed = lists.find((q) => q.isError);

  const restart = () => {
    setFiles([]);
    setResult(null);
    preview.reset();
  };

  const body = () => {
    if (result) return <ImportDone result={result} onAgain={restart} />;
    if (failed) return <ErrorState error={failed.error} onRetry={() => failed.refetch()} />;
    if (lists.some((q) => q.isPending)) return <LoadingState />;
    if (preview.isSuccess) {
      return (
        <ImportReview
          files={files}
          preview={preview.data}
          options={{
            types: types.data!.items,
            categories: categories.data!.items,
            technologies: technologies.data!.items,
            licenses: licenses.data!.items,
          }}
          onBack={restart}
          onDone={setResult}
        />
      );
    }
    return (
      <div className="flex flex-col gap-4">
        <FileDrop files={files} onFiles={setFiles} disabled={preview.isPending} />
        {preview.isError ? <ErrorState error={preview.error} /> : null}
        <div>
          <Button
            disabled={files.length === 0 || preview.isPending}
            onClick={() => preview.mutate(files)}
          >
            {preview.isPending ? 'Checking…' : 'Preview import'}
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Import</h1>
        <p className="text-muted-foreground">
          Bring in source files, a project ZIP or a CodeAtlas export. You see what will be created
          before anything is saved.
        </p>
      </div>
      {body()}
    </div>
  );
};
