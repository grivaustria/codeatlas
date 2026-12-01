import type { ReactNode } from 'react';
import { Download, ExternalLink, Maximize, Minimize, ZoomIn, ZoomOut, type LucideIcon } from 'lucide-react';
import type { Fullscreen } from './use-fullscreen';
import type { Zoom } from './use-zoom-steps';

const BUTTON =
  'inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-35';

type ToolbarButtonProps = {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  /** Show the label next to the icon instead of only to screen readers. */
  showLabel?: boolean;
};

export function ToolbarButton({ icon: Icon, label, onClick, disabled = false, showLabel = false }: ToolbarButtonProps) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={showLabel ? undefined : label} title={label} className={BUTTON}>
      <Icon aria-hidden="true" className="size-4" />
      {showLabel ? label : null}
    </button>
  );
}

export function Toolbar({ label = 'Viewer controls', children }: { label?: string; children: ReactNode }) {
  return (
    <div role="toolbar" aria-label={label} className="flex flex-wrap items-center gap-1 border-b bg-muted/60 px-2 py-1">
      {children}
    </div>
  );
}

export function ToolbarDivider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />;
}

export function ZoomControls({ zoom }: { zoom: Zoom }) {
  return (
    <>
      <ToolbarButton icon={ZoomOut} label="Zoom out" onClick={zoom.zoomOut} disabled={!zoom.canZoomOut} />
      <button type="button" onClick={zoom.fit} title="Fit to viewer" aria-label={`Zoom ${zoom.label}. Fit to viewer`} className={`${BUTTON} w-14 font-mono`}>
        {zoom.label}
      </button>
      <ToolbarButton icon={ZoomIn} label="Zoom in" onClick={zoom.zoomIn} disabled={!zoom.canZoomIn} />
    </>
  );
}

/** Fullscreen, open in a new tab and download; the last two always work as a fallback. */
export function FileActions({ href, fileName, fullscreen }: { href: string; fileName: string; fullscreen: Fullscreen }) {
  return (
    <div className="ml-auto flex items-center gap-1">
      {fullscreen.supported ? (
        <ToolbarButton
          icon={fullscreen.active ? Minimize : Maximize}
          label={fullscreen.active ? 'Exit fullscreen' : 'Fullscreen'}
          onClick={fullscreen.toggle}
        />
      ) : null}
      <a href={href} target="_blank" rel="noopener noreferrer" title="Open in a new tab" aria-label="Open in a new tab" className={BUTTON}>
        <ExternalLink aria-hidden="true" className="size-4" />
      </a>
      <a href={href} download={fileName} target="_blank" rel="noopener noreferrer" className={BUTTON}>
        <Download aria-hidden="true" className="size-4" />
        Download
      </a>
    </div>
  );
}
