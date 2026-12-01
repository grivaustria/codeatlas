```ts
const text = rowsToMarkdown(items.map((i) => [i.quantity, i.unit, i.name]));
const rows = markdownToRows(text, 3);
```
