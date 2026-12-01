import { ByteBadge } from './byte-badge';

export const SizeLabel = ({ bytes }: { bytes: number }) => <label>Size <ByteBadge bytes={bytes} /></label>;
