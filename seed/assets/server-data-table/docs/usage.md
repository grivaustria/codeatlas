```tsx
const [params, update] = useListParams(route.useSearch(), (next) => navigate({ search: next, replace: true }));
const list = useCustomers(params);
<DataTable caption="Customers" columns={columns} rows={list.data?.items ?? []} rowId={(r) => r.uid}
  sort={params.sort} onSortChange={(sort) => update({ sort })} />
<RangePagination … onPageChange={(page) => update({ page })} />
```
