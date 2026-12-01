```tsx
<RangePagination page={meta.page} pageSize={meta.pageSize} totalCount={meta.totalCount}
  onPageChange={(page) => update({ page })} onPageSizeChange={(pageSize) => update({ pageSize, page: 1 })} />
```
