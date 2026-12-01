```ts
const result = await runWithToast(() => archive.mutateAsync(uid), toast, {
  success: 'Archived.',
  error: (e) => describeError(e).message,
});
if (result.ok) close();
```
