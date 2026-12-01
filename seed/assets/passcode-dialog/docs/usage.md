```tsx
<PasscodeDialog
  title="Admin"
  description="Enter the 12-character passcode."
  length={12}
  onSubmit={async (code) => { await signIn(code); navigate('/admin'); }}
  messageFor={(e) => (isTooManyRequests(e) ? 'Too many attempts. Wait a minute.' : 'Incorrect passcode.')}
  onClose={close}
/>
```
