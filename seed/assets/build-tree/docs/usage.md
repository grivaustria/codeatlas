```ts
const menu = buildTree(modules.map((m) => ({ id: m.uid, parentId: m.parentUid, order: m.sortOrder, label: m.name })));
```
