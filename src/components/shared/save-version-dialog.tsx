import { useState } from 'react';
import { useCreateVersion } from '@/api/versions';
import type { Bump, VersionDetail } from '@/api/versions';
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
import { Textarea } from '@/components/ui/textarea';
import { nextVersion, type SnapshotBody } from '@/utils/version-input';

const BUMPS: { value: Bump; label: string; hint: string }[] = [
  { value: 'patch', label: 'Patch', hint: 'Fixes and small changes' },
  { value: 'minor', label: 'Minor', hint: 'New, backwards-compatible features' },
  { value: 'major', label: 'Major', hint: 'Breaking changes' },
];

const MAX_DESCRIPTION = 1000;

type SaveVersionDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assetUid: string;
  /** The version the edit started from (null when the asset has none yet). */
  baseVersion: string | null;
  /** The full snapshot to save; called when the owner confirms. */
  body: () => SnapshotBody;
  onSaved: (version: VersionDetail) => void;
};

/**
 * Saving never overwrites history (FR-VER-02): the owner picks the semver bump (patch preselected)
 * and may describe the change; the server creates the new immutable version.
 */
export function SaveVersionDialog({
  open,
  onOpenChange,
  assetUid,
  baseVersion,
  body,
  onSaved,
}: SaveVersionDialogProps) {
  const save = useCreateVersion();
  const [bump, setBump] = useState<Bump>('patch');
  const [description, setDescription] = useState('');
  const tooLong = description.length > MAX_DESCRIPTION;

  const confirm = () => {
    if (tooLong) return;
    save.mutate(
      {
        assetUid,
        input: { ...body(), bump, changeDescription: description.trim() || null, baseVersion },
      },
      {
        onSuccess: (version) => {
          setDescription('');
          setBump('patch');
          onSaved(version);
        },
      }
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) save.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Save as a new version</DialogTitle>
          <DialogDescription>
            {baseVersion
              ? `Version ${baseVersion} stays as it is; your changes become a new version.`
              : 'This becomes the first version of the asset.'}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            confirm();
          }}
        >
          {baseVersion ? (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 text-sm font-medium">Change size</legend>
              {BUMPS.map((b) => (
                <label key={b.value} className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="bump"
                    value={b.value}
                    checked={bump === b.value}
                    onChange={() => setBump(b.value)}
                  />
                  <span className="font-medium">{b.label}</span>
                  <span className="text-muted-foreground">{b.hint}</span>
                  <span className="ml-auto font-mono text-xs">
                    {nextVersion(baseVersion, b.value)}
                  </span>
                </label>
              ))}
            </fieldset>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="version-description">What changed? (optional)</Label>
            <Textarea
              id="version-description"
              value={description}
              aria-invalid={tooLong ? true : undefined}
              aria-describedby={tooLong ? 'version-description-error' : undefined}
              onChange={(e) => setDescription(e.target.value)}
            />
            {tooLong ? (
              <p id="version-description-error" role="alert" className="text-destructive text-xs">
                At most {MAX_DESCRIPTION} characters.
              </p>
            ) : null}
          </div>
          <p className="text-sm">
            New version:{' '}
            <span className="font-mono font-medium" data-testid="next-version">
              {nextVersion(baseVersion, bump)}
            </span>
          </p>
          {save.isError ? <ErrorState error={save.error} /> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending || tooLong}>
              {save.isPending ? 'Saving…' : 'Save version'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
