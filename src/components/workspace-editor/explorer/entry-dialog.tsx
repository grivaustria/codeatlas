import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { FormField } from '@/components/shared/form-field';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { baseName, joinPath } from '@/utils/workspace-tree';
import { entrySchema, type EntryContext, type EntryMode, type EntryValues } from './entry-schema';
import { useReturnFocus } from '@/hooks/use-return-focus';

type EntryDialogProps = {
  mode: EntryMode | null;
  context: EntryContext;
  onOpenChange: (open: boolean) => void;
  /** Receives the full new path. */
  onSubmit: (path: string) => void;
};

const TITLES: Record<EntryMode, string> = {
  file: 'New file',
  folder: 'New folder',
  rename: 'Rename',
};

/** New file, new folder or rename. Changes stay local until the workspace is saved. */
export const EntryDialog = ({ mode, context, onOpenChange, onSubmit }: EntryDialogProps) => {
  const schema = useMemo(() => entrySchema(context), [context]);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EntryValues>({
    resolver: zodResolver(schema),
    values: { name: mode === 'rename' && context.current ? baseName(context.current) : '' },
  });

  const submit = handleSubmit(({ name }) => {
    onSubmit(joinPath(context.folder, name.trim()));
    onOpenChange(false);
  });

  const returnFocus = useReturnFocus(mode !== null);
  return (
    <Dialog open={mode !== null} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={returnFocus}>
        <DialogHeader>
          <DialogTitle>{mode ? TITLES[mode] : ''}</DialogTitle>
          <DialogDescription>
            {context.folder ? `In ${context.folder}/` : 'In the workspace root'}. Save the workspace
            to keep the change.
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <FormField
            id="entry-name"
            label="Name"
            autoFocus
            autoComplete="off"
            error={errors.name}
            {...register('name')}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{mode === 'rename' ? 'Rename' : 'Create'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
