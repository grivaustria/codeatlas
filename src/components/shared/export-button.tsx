import { Download } from 'lucide-react';
import { useDownloadExport, type ExportTarget } from '@/api/import-export';
import { Button } from '@/components/ui/button';
import { describeError } from '@/utils/friendly-error';

type ExportButtonProps = {
  target: ExportTarget;
  label: string;
  /** Accessible name when the visible label alone is ambiguous; must contain the visible label (WCAG 2.5.3). */
  ariaLabel?: string;
  disabled?: boolean;
};

/** Downloads an export ZIP (FR-IO-02, D-46); a failure is shown next to the button, never thrown. */
export const ExportButton = ({ target, label, ariaLabel, disabled }: ExportButtonProps) => {
  const download = useDownloadExport();
  return (
    <span className="inline-flex flex-col gap-1">
      <Button
        variant="outline"
        aria-label={ariaLabel}
        disabled={disabled || download.isPending}
        onClick={() => download.mutate(target)}
      >
        <Download aria-hidden /> {download.isPending ? 'Preparing…' : label}
      </Button>
      {download.isError ? (
        <span role="alert" className="text-destructive max-w-56 text-xs">
          {describeError(download.error).message}
        </span>
      ) : null}
    </span>
  );
};
