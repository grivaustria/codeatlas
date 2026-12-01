```tsx
const panel = useRef<HTMLDivElement>(null);
useDialog(panel, onClose);
return (
  <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>…</div>
);
```
