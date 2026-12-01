# Timezone-safe date converters

`new Date('2026-03-01').toISOString()` can give the previous day east or west of UTC. These helpers stay on the local calendar.
