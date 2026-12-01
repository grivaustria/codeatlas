```tsx
<SearchablePicker label="Customer" queryKey={['customers', 'picker']}
  fetchPage={(search, page, signal) => listCustomerOptions({ search, page, pageSize: 20 }, signal)}
  value={chosen} onChange={setChosen} recentKey="picker.customers.recent" />
```
