```ts
const supplierList = pagedListOptions(['suppliers'], listSuppliers);
const list = useQuery(supplierList({ page, pageSize: 20, search }));
```
