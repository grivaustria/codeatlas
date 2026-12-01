```tsx
const frame = useRef<HTMLDivElement>(null);
const fullscreen = useFullscreen(frame);
{fullscreen.supported ? <button onClick={fullscreen.toggle}>{fullscreen.active ? 'Exit' : 'Fullscreen'}</button> : null}
```
