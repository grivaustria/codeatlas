import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import type { Bump, VersionDetail } from '@/api/versions';
import { ErrorState } from '@/components/shared/state-views';
import { TextareaField } from '@/components/shared/textarea-field';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { nextVersion } from '@/utils/version-input';
import { useReturnFocus } from '@/hooks/use-return-focus';

const BUMPS: { value: Bump; label: string; hint: string }[] = [
  { value: 'patch', label: 'Patch', hint: 'Fixes and small changes' },
  { value: 'minor', label: 'Minor', hint: 'New, backwards-compatible features' },
  { value: 'major', label: 'Major', hint: 'Breaking changes' },
];

/** Mirrors the server: every owner-created version needs a description (D-40). */
const versionSchema = z.object({
  bump: z.enum(['patch', 'minor', 'major']),
  changeDescription: z
    .string()
    .trim()
    .min(1, 'Describe what changed.')
    .max(1000, 'At most 1000 characters.'),
});

export type VersionChoice = z.infer<typeof versionSchema>;

type SaveVersionDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The version the new one follows (null when the asset has none yet). */
  baseVersion: string | null;
  /** Creates the version; rejects with the API error, which the dialog shows. */
  onSubmit: (choice: VersionChoice) => Promise<VersionDetail>;
  onSaved: (version: VersionDetail) => void;
  title?: string;
  intro?: string;
  confirmLabel?: string;
};

/**
 * Saving never overwrites history (FR-VER-01/02): the owner picks the semver bump (patch preselected),
 * sees the next number and describes the change; the server creates the new immutable version.
 */
export function SaveVersionDialog(props: SaveVersionDialogProps) {
  const { open, onOpenChange, baseVersion, onSubmit, onSaved } = props;
  const { title = 'Save as a new version', confirmLabel = 'Save version' } = props;
  const intro =
    props.intro ??
    (baseVersion
      ? `Version ${baseVersion} stays as it is; your changes become a new version.`
      : 'This becomes the first version of the asset.');
  const [failure, setFailure] = useState<unknown>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<VersionChoice>({
    resolver: zodResolver(versionSchema),
    defaultValues: { bump: 'patch', changeDescription: '' },
  });
  const bump = useWatch({ control, name: 'bump' });

  const close = (next: boolean) => {
    if (!next) {
      setFailure(null);
      reset();
    }
    onOpenChange(next);
  };

  const submit = handleSubmit(async (choice) => {
    setFailure(null);
    try {
      const version = await onSubmit(choice);
      reset();
      onSaved(version);
    } catch (error) {
      setFailure(error);
    }
  });

  const returnFocus = useReturnFocus(open);
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent onCloseAutoFocus={returnFocus}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{intro}</DialogDescription>
        </DialogHeader>
        <form noValidate className="flex flex-col gap-4" onSubmit={submit}>
          {baseVersion ? (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 text-sm font-medium">Change size</legend>
              {BUMPS.map((b) => (
                <label key={b.value} className="flex items-center gap-2 text-sm">
                  <input type="radio" value={b.value} {...register('bump')} />
                  <span className="font-medium">{b.label}</span>
                  <span className="text-muted-foreground">{b.hint}</span>
                  <span className="ml-auto font-mono text-xs">
                    {nextVersion(baseVersion, b.value)}
                  </span>
                </label>
              ))}
            </fieldset>
          ) : null}
          <TextareaField
            id="version-description"
            label="What changed?"
            error={errors.changeDescription}
            {...register('changeDescription')}
          />
          <p className="text-sm">
            New version:{' '}
            <span className="font-mono font-medium" data-testid="next-version">
              {nextVersion(baseVersion, bump)}
            </span>
          </p>
          {failure ? <ErrorState error={failure} /> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
