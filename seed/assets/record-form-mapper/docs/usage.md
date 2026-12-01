```ts
const form = useForm({ defaultValues: toSupplierForm(record) });
const onSubmit = form.handleSubmit((values) => save.mutate(toSupplierRequest(values)));
```
