```tsx
const { can } = usePermission(session.role);
{can('record.create') ? <button onClick={openCreate}>New</button> : null}
```
