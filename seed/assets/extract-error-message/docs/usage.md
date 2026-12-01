```ts
catch (error) {
  const fromBlob = await errorFromBlob(error);
  const { message } = fromBlob?.message ? { message: fromBlob.message } : errorDetails(error);
  showToast(message);
}
```
