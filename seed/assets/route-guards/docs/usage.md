```tsx
<Route path="/settings" element={<ProtectedRoute isAuthenticated={Boolean(user)}><Settings /></ProtectedRoute>} />
<Route path="/login" element={<PublicOnlyRoute isAuthenticated={Boolean(user)}><Login /></PublicOnlyRoute>} />
```
