import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useSaveReference } from '@/api/classification';
import type { Category } from '@/api/classification';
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
import { useReturnFocus } from '@/hooks/use-return-focus';

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Give the category a name.').max(80, 'At most 80 characters.'),
  description: z.string().max(500, 'At most 500 characters.'),
  parentUid: z.string(),
  sortOrder: z.coerce.number<string>().int('Use a whole number.').min(0).max(9999),
});

type CategoryForm = z.input<typeof categorySchema>;
type CategoryValues = z.output<typeof categorySchema>;

type CategoryDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Undefined: create. */
  category?: Category;
  /** Active categories that may be chosen as the parent. */
  parents: Category[];
};

export const CategoryDialog = ({ open, onOpenChange, category, parents }: CategoryDialogProps) => {
  const save = useSaveReference('categories');
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoryForm, unknown, CategoryValues>({
    resolver: zodResolver(categorySchema),
    values: {
      name: category?.name ?? '',
      description: category?.description ?? '',
      parentUid: category?.parentUid ?? '',
      sortOrder: String(category?.sortOrder ?? 0),
    },
  });

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      {
        uid: category?.uid,
        input: {
          name: values.name,
          description: values.description || null,
          parentUid: values.parentUid || null,
          sortOrder: values.sortOrder,
        },
      },
      { onSuccess: () => onOpenChange(false) }
    )
  );

  const returnFocus = useReturnFocus(open);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={returnFocus}>
        <DialogHeader>
          <DialogTitle>{category ? 'Edit category' : 'New category'}</DialogTitle>
          <DialogDescription>Categories can nest one inside another.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          <FormField id="category-name" label="Name" error={errors.name} {...register('name')} />
          <FormField
            id="category-description"
            label="Description"
            error={errors.description}
            {...register('description')}
          />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="category-parent">Parent</Label>
            <NativeSelect id="category-parent" {...register('parentUid')}>
              <option value="">None (top level)</option>
              {parents
                .filter((p) => p.uid !== category?.uid)
                .map((p) => (
                  <option key={p.uid} value={p.uid}>
                    {p.parentName ? `${p.parentName} / ${p.name}` : p.name}
                  </option>
                ))}
            </NativeSelect>
          </div>
          <FormField
            id="category-sort"
            label="Sort order"
            type="number"
            error={errors.sortOrder}
            {...register('sortOrder')}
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
