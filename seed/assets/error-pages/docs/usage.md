```tsx
const router = createRouter({
  notFoundComponent: () => <NotFoundPage />,
  defaultErrorComponent: ({ reset }) => <ErrorPage onRetry={reset} />,
});
```
