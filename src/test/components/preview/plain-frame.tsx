import { useEffect } from 'react';
import type { PreviewFrameProps } from '@/components/preview/preview-types';

/**
 * A stand-in for the Sandpack frame (which needs a browser and the hosted bundler). Passed through the
 * `frame`/`previewFrame` props, so the real panel, builder and editor run and only `@/api/client` is
 * mocked (E3). It shows what it was given and reports console output, status and a compile error.
 */
export const PlainFrame = ({ setup, runKey, onConsole, onStatus, onError }: PreviewFrameProps) => {
  const broken = Object.values(setup.files).some((code) => code.includes('BROKEN'));

  useEffect(() => {
    onStatus(broken ? 'error' : 'ready');
    onError(
      broken ? { message: 'Unexpected token', path: 'preview.tsx', line: 2, column: 3 } : null
    );
    onConsole([{ id: `run-${runKey}`, level: 'log', text: `rendered run ${runKey}` }]);
  }, [broken, runKey, onConsole, onStatus, onError]);

  return (
    <div role="region" aria-label="Preview frame">
      <p>entry: {setup.entry}</p>
      <p>run: {runKey}</p>
      <p>dependencies: {Object.keys(setup.dependencies).sort().join(', ')}</p>
      <pre aria-label="Preview files">{Object.keys(setup.files).sort().join('\n')}</pre>
      <pre aria-label="Preview source">{setup.files['/preview.tsx'] ?? ''}</pre>
      <pre aria-label="Preview props">{setup.files['/__codeatlas/props.json'] ?? ''}</pre>
    </div>
  );
};
