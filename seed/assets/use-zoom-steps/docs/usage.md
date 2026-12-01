```tsx
const zoom = useZoomSteps();
<img style={zoom.zoom === null ? undefined : { width: `${zoom.zoom}%` }} />
```
