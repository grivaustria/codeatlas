import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useSaveTag } from '@/api/tags';
import type { Tag } from '@/api/tags';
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
import { tagSchema, type TagValues } from './tag-schema';
import { useReturnFocus } from '@/hooks/use-return-focus';

type TagDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Undefined: create. */
  tag?: Tag;
};

export const TagDialog = ({ open, onOpenChange, tag }: TagDialogProps) => {
  const save = useSaveTag();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TagValues>({
    resolver: zodResolver(tagSchema),
    values: { name: tag?.name ?? '' },
  });

  const onSubmit = handleSubmit((values) =>
    save.mutate({ uid: tag?.uid, input: values }, { onSuccess: () => onOpenChange(false) })
  );

  const returnFocus = useReturnFocus(open);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={returnFocus}>
        <DialogHeader>
          <DialogTitle>{tag ? 'Rename tag' : 'New tag'}</DialogTitle>
          <DialogDescription>
            {tag
              ? 'Every asset with this tag shows the new name.'
              : 'Tags label assets across types.'}
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          <FormField id="tag-name" label="Name" error={errors.name} {...register('name')} />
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
