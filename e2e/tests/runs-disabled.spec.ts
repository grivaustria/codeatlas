import { expect, test } from '@playwright/test';
import { ownerApi, seedScratch } from '../helpers/api';
import { signIn } from '../helpers/login';
import { snap } from '../helpers/screenshot';

const SUITE = 'runs-disabled';

// The E2E API runs with Execution__Enabled=false, as production does (D-58).
test('with server runs off, Run on a Python project explains why and queues nothing', async ({
  page,
}, testInfo) => {
  const api = await ownerApi();
  const uid = await seedScratch(api, `E2E Python ${Date.now().toString(36)}`, 'static', [
    { path: 'main.py', content: "print('hello from e2e')\n" },
  ]);
  await signIn(page);
  await page.goto(`/scratch/${uid}`);
  await expect(page.getByRole('tree', { name: 'Workspace files' })).toBeVisible({
    timeout: 30_000,
  });

  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Run', selected: true })).toBeVisible();
  await expect(
    page.getByRole('status').filter({ hasText: 'Server runs (C#, Python, SQL) are off' })
  ).toBeVisible();
  await snap(page, testInfo, SUITE, '01-run-refused');

  const availability = await api.get('/api/runs/availability');
  expect(((await availability.json()) as { data: { enabled: boolean } }).data.enabled).toBe(false);
  await api.dispose();
});
