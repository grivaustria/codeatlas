```tsx
const box = useRef<HTMLDivElement>(null);
const near = useNearViewport(box);
return <div ref={box}>{near ? <Thumbnail /> : <Placeholder />}</div>;
```
