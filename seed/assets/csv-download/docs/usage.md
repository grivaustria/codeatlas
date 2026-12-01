```ts
const csv = buildCsv(rows, [
  { header: 'Name', value: (r) => r.name },
  { header: 'Total', value: (r) => r.total },
]);
downloadCsv(csv, 'orders-2026-11');
```
