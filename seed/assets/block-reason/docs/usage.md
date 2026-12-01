```tsx
const reason = blockReason(ctx, SUBMIT_RULES);
<button disabled={reason !== null} aria-describedby="submit-reason">Submit</button>
{reason ? <p id="submit-reason" className="text-xs text-muted-foreground">{reason}</p> : null}
```
