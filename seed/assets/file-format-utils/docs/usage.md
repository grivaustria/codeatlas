```ts
const problem = checkFile(file, { extensions: ['.pdf', '.png'], maxBytes: 5 * 1024 ** 2 });
if (problem) setError(problem);
```
