import { Star } from 'lucide-react';
import { useSetAssetFavorite } from '@/api/assets';
import type { Asset } from '@/api/assets';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

/** Owner-only star (FR-LIB-08). Callers hide it from visitors; the API refuses them anyway. */
export const FavoriteToggle = ({ asset }: { asset: Asset }) => {
  const setFavorite = useSetAssetFavorite();
  const on = asset.isFavorite;
  return (
    <Button
      variant="outline"
      aria-pressed={on}
      disabled={setFavorite.isPending}
      onClick={() => setFavorite.mutate({ uid: asset.uid, favorite: !on })}
    >
      <Star aria-hidden className={cn(on ? 'fill-primary text-primary' : null)} />
      {on ? 'Favorite' : 'Add to favorites'}
    </Button>
  );
};
