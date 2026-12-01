```tsx
<ConfirmDialog open={Boolean(target)} title="Archive supplier?" message="It disappears from lists; you can restore it."
  confirmLabel="Archive" destructive onConfirm={() => archive.mutateAsync(target!.uid)} onClose={() => setTarget(null)} />
```
