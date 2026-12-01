import { useRef, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { useFullscreen } from './use-fullscreen';
import { useZoomSteps } from './use-zoom-steps';
import { FileActions, Toolbar, ZoomControls } from './viewer-toolbar';

type ImageViewerProps = {
  src: string;
  alt: string;
  fileName: string;
};

/** Loads the image only when the viewer opens; when zoomed, the frame scrolls to pan. */
export function ImageViewer({ src, alt, fileName }: ImageViewerProps) {
  const frame = useRef<HTMLDivElement>(null);
  const zoom = useZoomSteps();
  const fullscreen = useFullscreen(frame);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');

  return (
    <div ref={frame} className="flex h-full min-h-0 flex-col bg-background">
      <Toolbar>
        <ZoomControls zoom={zoom} />
        <FileActions href={src} fileName={fileName} fullscreen={fullscreen} />
      </Toolbar>
      <div
        tabIndex={0}
        aria-label={`${alt}. Scroll to pan when zoomed.`}
        className="relative min-h-0 flex-1 overflow-auto p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        {status === 'loading' ? (
          <LoaderCircle aria-label="Loading image" className="absolute top-1/2 left-1/2 size-6 -translate-1/2 animate-spin text-muted-foreground" />
        ) : null}
        {status === 'failed' ? (
          <p role="alert" className="p-6 text-center text-sm text-muted-foreground">
            The image could not be loaded. Try opening it in a new tab or downloading it.
          </p>
        ) : null}
        <img
          src={src}
          alt={alt}
          decoding="async"
          onLoad={() => setStatus('ready')}
          onError={() => setStatus('failed')}
          className={`mx-auto ${status === 'failed' ? 'hidden' : ''} ${zoom.zoom === null ? 'h-full w-full object-contain' : 'h-auto max-w-none'}`}
          style={zoom.zoom === null ? undefined : { width: `${zoom.zoom}%` }}
        />
      </div>
    </div>
  );
}
