import { useNavigate } from '@tanstack/react-router';
import { History } from 'lucide-react';
import { useState } from 'react';
import { useRestoreVersion } from '@/api/versions';
import { SaveVersionDialog } from '@/components/shared/save-version-dialog';
import { Button } from '@/components/ui/button';

type RestoreVersionProps = {
  assetUid: string;
  slug: string;
  /** The version to restore. */
  version: string;
  /** The asset's current version: the new one follows it. */
  currentVersion: string | null;
  size?: 'sm' | 'default';
};

/**
 * Restore (FR-VER-03, D-41): the old version's full snapshot becomes a new current version; nothing in the
 * history changes. Then the history opens.
 */
export const RestoreVersion = ({
  assetUid,
  slug,
  version,
  currentVersion,
  size,
}: RestoreVersionProps) => {
  const navigate = useNavigate();
  const restore = useRestoreVersion();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size={size}
        variant="outline"
        aria-label={`Restore version ${version}`}
        onClick={() => setOpen(true)}
      >
        <History aria-hidden /> Restore
      </Button>
      <SaveVersionDialog
        open={open}
        onOpenChange={setOpen}
        baseVersion={currentVersion}
        title={`Restore version ${version}`}
        intro={`Version ${version}'s files, documentation, examples, dependencies and properties become a new version after ${currentVersion ?? 'the current one'}. No version is changed or removed.`}
        confirmLabel="Restore"
        onSubmit={(choice) => restore.mutateAsync({ assetUid, version, input: choice })}
        onSaved={() => {
          setOpen(false);
          navigate({ to: '/assets/$slug', params: { slug }, search: { tab: 'history' } });
        }}
      />
    </>
  );
};
