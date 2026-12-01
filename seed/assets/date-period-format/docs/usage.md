```ts
formatDate('2026-11-24');                       // "Nov 24, 2026"
formatDate('2026-11-24', 'month');              // "Nov 2026"
formatPeriod('2025-05-01', null, 'month');      // "May 2025 – Present"
formatDuration('2025-05-01', '2026-06-30', 'month'); // "1 yr 2 mos"
isExpired('2026-01-31', '2026-02-01');          // true
```
