```tsx
const dialog = useDialogState<Supplier>();
<button onClick={dialog.openCreate}>New</button>
<button onClick={() => dialog.openWith(row)}>Edit</button>
<SupplierDialog open={dialog.open} supplier={dialog.data} onOpenChange={dialog.onOpenChange} />
```
