```tsx
const options = toOptions(categories, { value: (c) => c.uid, label: (c) => c.name, empty: 'All categories' });
<select>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
```
