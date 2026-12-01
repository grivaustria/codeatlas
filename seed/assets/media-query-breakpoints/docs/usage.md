```ts
const Card = styled.div`
  padding: 1rem;
  ${breakpoints.tablet} { padding: 2rem; }
  ${breakpointsBetween('tablet', 'laptop')} { columns: 2; }
`;
```
