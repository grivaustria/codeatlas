import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useCreateScratch, useRenameScratch } from '@/api/workspaces';
import type { ScratchSummary } from '@/api/workspaces';
import { PREVIEW_TEMPLATES, STARTER_FILES } from '@/components/preview/preview-files';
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
import { scratchSchema, type ScratchValues } from './scratch-schema';
import { useReturnFocus } from '@/hooks/use-return-focus';

type ScratchDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Undefined: create a new project; otherwise rename this one. */
  item?: ScratchSummary;
};

/** New scratch project (name + template, starter file) or rename (D-35). */
export const ScratchDialog = ({ open, onOpenChange, item }: ScratchDialogProps) => {
  const navigate = useNavigate();
  const create = useCreateScratch();
  const rename = useRenameScratch();
  const pending = create.isPending || rename.isPending;
  const failure = create.error ?? rename.error;
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ScratchValues>({
    resolver: zodResolver(scratchSchema),
    values: { name: item?.name ?? '', template: item?.template ?? 'react-ts' },
  });

  const onSubmit = handleSubmit(async (values) => {
    if (item) {
      await rename.mutateAsync({ uid: item.uid, name: values.name });
      onOpenChange(false);
      return;
    }
    const starter = STARTER_FILES[values.template];
    const workspace = await create.mutateAsync({
      name: values.name,
      template: values.template,
      files: [{ path: starter.path, content: starter.content }],
    });
    onOpenChange(false);
    navigate({ to: '/scratch/$uid', params: { uid: workspace.uid } });
  });

  const returnFocus = useReturnFocus(open);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={returnFocus}>
        <form noValidate onSubmit={(e) => void onSubmit(e).catch(() => undefined)}>
          <DialogHeader>
            <DialogTitle>{item ? 'Rename scratch project' : 'New scratch project'}</DialogTitle>
            <DialogDescription>
              {item
                ? 'Only the name changes.'
                : 'A private playground. It never becomes an asset unless you promote it.'}
            </DialogDescription>
          </DialogHeader>
          <div className="my-4 flex flex-col gap-4">
            <FormField id="scratch-name" label="Name" error={errors.name} {...register('name')} />
            {item ? null : (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="scratch-template">Template</Label>
                <NativeSelect id="scratch-template" {...register('template')}>
                  {PREVIEW_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
            {failure ? <ErrorState error={failure} /> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {item ? 'Rename' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
