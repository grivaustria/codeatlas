```tsx
const debounced = useDebouncedValue(term.trim());
const search = debounced.length >= MIN_SEARCH_LENGTH ? debounced : undefined;
```
