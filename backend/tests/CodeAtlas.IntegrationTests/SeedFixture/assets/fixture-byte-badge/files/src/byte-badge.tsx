import { formatBytes } from './format-bytes';

export function ByteBadge({ bytes }: { bytes: number }) {
  return <span className="rounded-full border px-2 text-xs">{formatBytes(bytes)}</span>;
}
