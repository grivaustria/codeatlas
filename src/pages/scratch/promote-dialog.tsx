import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useLicenseOptions, useReferenceOptions } from '@/api/classification';
import { usePromoteScratch, useWorkspace } from '@/api/workspaces';
import { ErrorState, LoadingState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AssetFields, type AssetFieldOptions } from '@/pages/assets/form/asset-fields';
import {
  assetSchema,
  licenseDefaults,
  toAssetInput,
  type AssetValues,
} from '@/pages/assets/form/asset-schema';
import { useReturnFocus } from '@/hooks/use-return-focus';

type PromoteDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  uid: string;
  name: string;
  /** Unsaved edits in the editor: promote uses the saved files only. */
  dirty?: boolean;
};

type PromoteFormProps = Omit<PromoteDialogProps, 'open'> & {
  revision: number;
  options: AssetFieldOptions;
};

const PromoteForm = ({ uid, name, dirty, revision, options, onOpenChange }: PromoteFormProps) => {
  const navigate = useNavigate();
  const promote = usePromoteScratch();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AssetValues>({
    resolver: zodResolver(assetSchema),
    defaultValues: {
      name,
      summary: '',
      typeCode: '',
      categoryUid: '',
      technologyCode: '',
      visibility: 'Private',
      ...licenseDefaults(),
    },
  });

  const onSubmit = handleSubmit((values) =>
    promote.mutate(
      { uid, input: { revision, asset: toAssetInput(values) } },
      {
        onSuccess: (asset) => {
          onOpenChange(false);
          navigate({ to: '/assets/$slug', params: { slug: asset.slug } });
        },
      }
    )
  );

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <AssetFields register={register} errors={errors} options={options} />
      {dirty ? (
        <p role="alert" className="text-destructive text-sm">
          Save your changes first: the new asset gets the saved files.
        </p>
      ) : null}
      {promote.isError ? <ErrorState error={promote.error} /> : null}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button type="submit" disabled={dirty || promote.isPending}>
          {promote.isPending ? 'Promoting…' : 'Promote to asset'}
        </Button>
      </DialogFooter>
    </form>
  );
};

/**
 * Scratch → Register (FR-SCR-02, D-36): registers an asset whose version 1.0.0 holds the saved files, and
 * the scratch project becomes that asset's workspace. Never automatic.
 */
export const PromoteDialog = (props: PromoteDialogProps) => {
  const { open, onOpenChange, uid } = props;
  const workspace = useWorkspace(uid, open);
  const types = useReferenceOptions('assetTypes');
  const categories = useReferenceOptions('categories');
  const technologies = useReferenceOptions('technologies');
  const licenses = useLicenseOptions();
  const queries = [workspace, types, categories, technologies, licenses];
  const failed = queries.find((q) => q.isError);

  const body = () => {
    if (failed) return <ErrorState error={failed.error} onRetry={() => failed.refetch()} />;
    if (queries.some((q) => q.isPending)) return <LoadingState />;
    return (
      <PromoteForm
        {...props}
        revision={workspace.data!.revision}
        options={{
          types: types.data!.items,
          categories: categories.data!.items,
          technologies: technologies.data!.items,
          licenses: licenses.data!.items,
        }}
      />
    );
  };

  const returnFocus = useReturnFocus(open);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={returnFocus} className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Promote to asset</DialogTitle>
          <DialogDescription>
            Registers a new asset at version 1.0.0 with this project&apos;s saved files. The project
            then opens as that asset&apos;s editor workspace; document it next in Edit content.
          </DialogDescription>
        </DialogHeader>
        {open ? body() : null}
      </DialogContent>
    </Dialog>
  );
};
