import { Link } from '@tanstack/react-router';
import { Lock } from 'lucide-react';
import type { Asset } from '@/api/assets';
import { Badge } from '@/components/ui/badge';

const formatDate = (iso: string) => {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

/** Compact asset rows: name (link), summary, type/technology badges, private marker, date. */
export const AssetRows = ({
  assets,
  dateOf = 'updated',
}: {
  assets: Asset[];
  dateOf?: 'created' | 'updated';
}) => {
  return (
    <ul className="divide-y rounded-lg border">
      {assets.map((asset) => (
        <li
          key={asset.uid}
          className="flex flex-col gap-1 p-3 sm:flex-row sm:items-center sm:gap-4"
        >
          <div className="min-w-0 flex-1">
            <Link
              to="/assets/$slug"
              params={{ slug: asset.slug }}
              className="font-medium hover:underline"
            >
              {asset.name}
            </Link>
            <p className="text-muted-foreground truncate text-sm">{asset.summary}</p>
            {asset.tags.length > 0 ? (
              <ul className="mt-1 flex flex-wrap gap-1" aria-label="Tags">
                {asset.tags.map((tag) => (
                  <li key={tag.slug} className="text-muted-foreground text-xs">
                    #{tag.name}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            {asset.visibility === 'Private' ? (
              <Badge variant="muted" title="Private: only you can see it">
                <Lock className="size-3" aria-hidden /> Private
              </Badge>
            ) : null}
            {!asset.isActive ? <Badge variant="muted">Archived</Badge> : null}
            <Badge>{asset.type.name}</Badge>
            {asset.technology ? <Badge variant="outline">{asset.technology.name}</Badge> : null}
            <span className="text-muted-foreground text-xs">
              {formatDate(
                dateOf === 'created' ? asset.createdAt : (asset.updatedAt ?? asset.createdAt)
              )}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
};
