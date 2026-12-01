```tsx
<AnimatePresence mode="wait">
  <PageTransition key={location.pathname}>{outlet}</PageTransition>
</AnimatePresence>
```
