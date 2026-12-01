import { useState } from 'react';

const DEFAULT_STEPS = [50, 75, 100, 125, 150, 200, 300];

/** Zoom percentage for image/PDF viewers. `zoom === null` means "fit to the viewer". */
export function useZoomSteps(steps: number[] = DEFAULT_STEPS) {
  const [zoom, setZoom] = useState<number | null>(null);
  const current = zoom ?? 100;
  return {
    zoom,
    label: zoom === null ? 'Fit' : `${zoom}%`,
    canZoomIn: current < steps[steps.length - 1],
    canZoomOut: current > steps[0],
    zoomIn: () => setZoom(steps.find((step) => step > current) ?? current),
    zoomOut: () => setZoom([...steps].reverse().find((step) => step < current) ?? current),
    fit: () => setZoom(null),
  };
}

export type Zoom = ReturnType<typeof useZoomSteps>;
