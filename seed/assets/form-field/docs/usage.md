```tsx
const { register, handleSubmit, formState: { errors } } = useForm<ContactValues>({ resolver: zodResolver(contactSchema) });
<FormField id="email" label="Email" hint="We never share it." error={errors.email} {...register('email')} />
```
