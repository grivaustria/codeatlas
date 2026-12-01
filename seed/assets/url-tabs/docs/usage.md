```tsx
const { tab } = route.useSearch();
<UrlTabs label="Customer" value={tab} onChange={(t) => navigate({ search: (s) => ({ ...s, tab: t }), replace: true })}
  tabs={[{ id: 'details', label: 'Details', panel: () => <Details /> }, { id: 'orders', label: 'Orders', panel: () => <Orders /> }]} />
```
