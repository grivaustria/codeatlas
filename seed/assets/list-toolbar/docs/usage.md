```tsx
<ListToolbar searchLabel="Search suppliers" search={params.q ?? ''} onSearchChange={(q) => update({ q })}
  showArchived={params.archived === 'true'} onShowArchivedChange={(a) => update({ archived: a ? 'true' : undefined })}
  onAdd={can('supplier.create') ? openCreate : undefined} addLabel="New supplier" />
```
