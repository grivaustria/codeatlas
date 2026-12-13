import { Star } from 'lucide-react';
import { useSetAssetFavorite } from '@/api/assets';
import type { Asset } from '@/api/assets';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

/** Owner-only star (FR-LIB-08). Callers hide it from visitors; the API refuses them anyway. */
/** `compact`: an icon button (the asset header); the label then lives in aria-label and the tooltip. */
export const FavoriteToggle = ({ asset, compact = false }: { asset: Asset; compact?: boolean }) => {
  const setFavorite = useSetAssetFavorite();
  const on = asset.isFavorite;
  const label = on ? 'Favorite' : 'Add to favorites';
  return (
    <Button
      variant="outline"
      size={compact ? 'icon' : 'default'}
      aria-label={compact ? label : undefined}
      title={compact ? (on ? 'Remove from favorites' : 'Add to favorites') : undefined}
      aria-pressed={on}
      disabled={setFavorite.isPending}
      onClick={() => setFavorite.mutate({ uid: asset.uid, favorite: !on })}
    >
      <Star aria-hidden className={cn(on ? 'fill-primary text-primary' : null)} />
      {compact ? null : label}
    </Button>
  );
};
