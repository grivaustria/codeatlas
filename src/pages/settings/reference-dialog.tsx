import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useSaveReference } from '@/api/classification';
import type { AssetType, Technology } from '@/api/classification';
import { FormField } from '@/components/shared/form-field';
import { ErrorState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useReturnFocus } from '@/hooks/use-return-focus';

const code = z
  .string()
  .trim()
  .min(1, 'Enter a code.')
  .max(32, 'At most 32 characters.')
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lower-case letters, digits and dashes.');

/** One form for both reference kinds; `extra` is the description (types) or editor language (technologies). */
const referenceSchema = z.object({
  code,
  name: z.string().trim().min(1, 'Enter a name.').max(64, 'At most 64 characters.'),
  extra: z.string().trim().max(500, 'At most 500 characters.'),
  sortOrder: z.coerce.number<string>().int('Use a whole number.').min(0).max(9999),
});

type ReferenceForm = z.input<typeof referenceSchema>;
type ReferenceValues = z.output<typeof referenceSchema>;

export type ReferenceDialogKind = 'assetTypes' | 'technologies';

type ReferenceDialogProps = {
  kind: ReferenceDialogKind;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item?: AssetType | Technology;
};

const LABELS = {
  assetTypes: { title: 'asset type', extra: 'Description', extraHint: undefined },
  technologies: {
    title: 'technology',
    extra: 'Editor language',
    extraHint: 'Monaco language id, e.g. typescript, csharp, sql.',
  },
} as const;

export const ReferenceDialog = ({ kind, open, onOpenChange, item }: ReferenceDialogProps) => {
  const save = useSaveReference(kind);
  const labels = LABELS[kind];
  const extra = item ? ('language' in item ? item.language : (item.description ?? '')) : '';
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ReferenceForm, unknown, ReferenceValues>({
    resolver: zodResolver(referenceSchema),
    values: {
      code: item?.code ?? '',
      name: item?.name ?? '',
      extra,
      sortOrder: String(item?.sortOrder ?? 0),
    },
  });

  const onSubmit = handleSubmit((values) => {
    if (kind === 'technologies' && !/^[a-z0-9-]+$/.test(values.extra)) {
      setError('extra', { message: 'Enter an editor language id, e.g. typescript.' });
      return;
    }
    const done = { onSuccess: () => onOpenChange(false) };
    const base = { code: values.code, name: values.name, sortOrder: values.sortOrder };
    if (kind === 'technologies') {
      save.mutate({ uid: item?.uid, input: { ...base, language: values.extra } }, done);
      return;
    }
    save.mutate({ uid: item?.uid, input: { ...base, description: values.extra || null } }, done);
  });

  const returnFocus = useReturnFocus(open);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={returnFocus}>
        <DialogHeader>
          <DialogTitle>{item ? `Edit ${labels.title}` : `New ${labels.title}`}</DialogTitle>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          <FormField
            id="ref-code"
            label="Code"
            hint="Stable id used in URLs and filters."
            error={errors.code}
            {...register('code')}
          />
          <FormField id="ref-name" label="Name" error={errors.name} {...register('name')} />
          <FormField
            id="ref-extra"
            label={labels.extra}
            hint={labels.extraHint}
            error={errors.extra}
            {...register('extra')}
          />
          <FormField
            id="ref-sort"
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
