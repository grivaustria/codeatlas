import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useSavePreviewDependency } from '@/api/preview';
import type { PreviewDependency } from '@/api/preview';
import { FormField } from '@/components/shared/form-field';
import { ErrorState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import {
  PACKAGE_TEMPLATES,
  previewPackageSchema,
  type PreviewPackageValues,
} from './preview-package-schema';
import { useReturnFocus } from '@/hooks/use-return-focus';

type PreviewPackageDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Undefined: create. */
  item?: PreviewDependency;
};

export const PreviewPackageDialog = ({ open, onOpenChange, item }: PreviewPackageDialogProps) => {
  const save = useSavePreviewDependency();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PreviewPackageValues>({
    resolver: zodResolver(previewPackageSchema),
    values: {
      template: item?.template ?? 'react-ts',
      packageName: item?.packageName ?? '',
      versionRange: item?.versionRange ?? '',
    },
  });

  const onSubmit = handleSubmit((values) =>
    save.mutate({ uid: item?.uid, input: values }, { onSuccess: () => onOpenChange(false) })
  );

  const returnFocus = useReturnFocus(open);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={returnFocus}>
        <DialogHeader>
          <DialogTitle>{item ? 'Edit preview package' : 'Allow a preview package'}</DialogTitle>
          <DialogDescription>
            Previews of this template may import the package. The preview bundler fetches it inside
            its sandbox; CodeAtlas never installs it.
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="package-template">Template</Label>
            <NativeSelect id="package-template" {...register('template')}>
              {PACKAGE_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <FormField
            id="package-name"
            label="npm package"
            autoComplete="off"
            error={errors.packageName}
            {...register('packageName')}
          />
          <FormField
            id="package-range"
            label="Version range"
            hint="For example ^2.1.0"
            autoComplete="off"
            error={errors.versionRange}
            {...register('versionRange')}
          />
          {save.isError ? <ErrorState error={save.error} /> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
