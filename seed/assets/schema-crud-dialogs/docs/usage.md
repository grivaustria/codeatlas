```tsx
const fields: FieldSpec<Supplier>[] = [
  { name: 'name', label: 'Name', kind: 'text', required: true, maxLength: 80 },
  { name: 'notes', label: 'Notes', kind: 'textarea' },
  { name: 'active', label: 'Active', kind: 'checkbox' },
];
<ResourceDialog open={open} mode={mode} title="Supplier" fields={fields} initial={row ?? empty}
  onClose={() => setOpen(false)} onSave={(values) => save.mutateAsync(values)} />
```
