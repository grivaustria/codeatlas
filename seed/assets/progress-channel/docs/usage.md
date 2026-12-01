```ts
export const scroll = createProgressChannel();
// writer
timeline.onUpdate = (p) => scroll.publish(p);
// reader in a component
useEffect(() => scroll.subscribe((p) => setActiveSection(sectionAt(p))), []);
```
