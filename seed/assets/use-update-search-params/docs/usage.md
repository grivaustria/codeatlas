```tsx
const [params, update] = useUpdateSearchParams();
update({ status: 'open', page: null }); // keeps q, sort, …; removes page
```
