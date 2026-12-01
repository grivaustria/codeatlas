| Function | Returns |
|---|---|
| `formatDate(iso, precision = 'day')` | `string` |
| `formatPeriod(start, end \| null, precision)` | `string` ("Present" for an open end) |
| `formatDuration(start, end \| null, precision, today?)` | `string`, `""` when the end is before the start |
| `formatPeriodWithDuration(start, end \| null, precision)` | `string` |
| `isExpired(expiresOn \| null, today?)` | `boolean` |
| `todayIso()` | today as `YYYY-MM-DD` in local time |
