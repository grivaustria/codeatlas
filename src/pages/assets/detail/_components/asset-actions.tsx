import { Link } from '@tanstack/react-router';
import {
  Archive,
  ArchiveRestore,
  ChevronDown,
  Download,
  FileArchive,
  FilePen,
  FileText,
  Loader2,
  MoreHorizontal,
  Package,
  Pencil,
  SquareCode,
} from 'lucide-react';
import { useState } from 'react';
import { useSetAssetActive } from '@/api/assets';
import type { Asset } from '@/api/assets';
import { useDownloadExport, type ExportTarget } from '@/api/import-export';
import { FavoriteToggle } from '@/components/shared/favorite-toggle';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useIsSignedIn } from '@/stores/auth-store';
import { canPackageForNpm } from '@/utils/npm-package';
import { tryCatch } from '@/utils/try-catch';

/**
 * The asset's actions: one primary (Open in editor), grouped Edit and Download menus, the favourite star and
 * an overflow menu with Archive (confirmed) or Restore. Visitors see only Download.
 */
export const AssetActions = ({ asset }: { asset: Asset }) => {
  const signedIn = useIsSignedIn();
  const download = useDownloadExport();
  const setActive = useSetAssetActive();
  const [confirmArchive, setConfirmArchive] = useState(false);

  const get = (target: ExportTarget, what: string) =>
    void tryCatch(() => download.mutateAsync(target), {
      success: `Downloaded ${what}.`,
      error: `Couldn't download ${what}.`,
    });
  const version = { assetUid: asset.uid, slug: asset.slug, version: 'current' };

  const changeActive = async (active: boolean) => {
    await tryCatch(() => setActive.mutateAsync({ uid: asset.uid, active }), {
      success: active ? `Restored “${asset.name}”.` : `Archived “${asset.name}”.`,
      error: active ? `Couldn't restore “${asset.name}”.` : `Couldn't archive “${asset.name}”.`,
      onSuccess: () => setConfirmArchive(false),
    });
  };

  const downloads = asset.currentVersion ? (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={download.isPending}>
          {download.isPending ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : (
            <Download aria-hidden />
          )}
          {download.isPending ? 'Preparing…' : 'Download'}
          <ChevronDown className="opacity-60" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem
          onSelect={() => get({ kind: 'version', ...version, part: 'all' }, 'the source ZIP')}
        >
          <FileArchive aria-hidden /> Source (ZIP)
        </DropdownMenuItem>
        {canPackageForNpm(asset) ? (
          <DropdownMenuItem onSelect={() => get({ kind: 'npm', ...version }, 'the npm package')}>
            <Package aria-hidden /> npm package
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem
          onSelect={() =>
            get({ kind: 'version', ...version, part: 'docs' }, 'the documentation ZIP')
          }
        >
          <FileText aria-hidden /> Documentation (ZIP)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ) : null;

  if (!signedIn) return <div className="flex flex-wrap items-start gap-2">{downloads}</div>;

  return (
    <div className="flex flex-wrap items-start gap-2">
      <Button asChild>
        <Link to="/assets/$slug/workspace" params={{ slug: asset.slug }}>
          <SquareCode aria-hidden /> Open in editor
        </Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">
            <Pencil aria-hidden /> Edit
            <ChevronDown className="opacity-60" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem asChild>
            <Link to="/assets/$slug/content" params={{ slug: asset.slug }}>
              <FilePen aria-hidden /> Edit content
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/assets/$slug/edit" params={{ slug: asset.slug }}>
              <Pencil aria-hidden /> Edit details
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {downloads}
      <FavoriteToggle asset={asset} compact />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label="More actions" title="More actions">
            <MoreHorizontal aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {asset.isActive ? (
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirmArchive(true)}>
              <Archive aria-hidden /> Archive…
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              disabled={setActive.isPending}
              onSelect={() => void changeActive(true)}
            >
              <ArchiveRestore aria-hidden /> Restore
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={confirmArchive} onOpenChange={setConfirmArchive}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Archive “{asset.name}”?</DialogTitle>
            <DialogDescription>
              It leaves the library lists and search. Its versions and documentation are kept, and
              you can restore it any time (filter the list by Status: Archived).
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmArchive(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={setActive.isPending}
              onClick={() => void changeActive(false)}
            >
              {setActive.isPending ? 'Archiving…' : 'Archive'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
