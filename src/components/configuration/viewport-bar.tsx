import { Monitor } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VIEWPORTS, type ViewportId } from './viewports';

type ViewportBarProps = {
  value: ViewportId;
  onChange: (id: ViewportId) => void;
};

/** Viewport presets for the preview frame (FR-RUN-05, D-34). */
export const ViewportBar = ({ value, onChange }: ViewportBarProps) => {
  return (
    <div role="group" aria-label="Preview viewport" className="flex items-center gap-1">
      <Monitor className="text-muted-foreground size-4" aria-hidden />
      {VIEWPORTS.map((v) => (
        <Button
          key={v.id}
          size="sm"
          variant={v.id === value ? 'secondary' : 'ghost'}
          aria-pressed={v.id === value}
          title={v.width ? `${v.width} px wide` : 'As wide as the panel'}
          onClick={() => onChange(v.id)}
        >
          {v.label}
        </Button>
      ))}
    </div>
  );
};
