```tsx
const [term, setTerm] = useState('');
const search = useDebounced(term.trim(), 250);
const results = useSearch(search);
```
