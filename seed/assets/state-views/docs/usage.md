```tsx
if (list.isPending) return <LoadingState />;
if (list.isError) return <ErrorState {...describeError(list.error)} onRetry={() => list.refetch()} />;
if (list.data.items.length === 0) return <EmptyState title="No suppliers yet" />;
```
