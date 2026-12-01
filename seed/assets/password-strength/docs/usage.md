```tsx
const strength = useMemo(() => getPasswordStrength(password), [password]);
<meter min={0} max={4} value={strength.score} /> {strength.label}
```
