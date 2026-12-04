import { expect, test } from '@playwright/test';

// Read-only checks of the live deployment: nothing here signs in or changes data. One refused sign-in with a user
// name that does not exist (never a real account, 06-e2e.md §4.3).
const API = (process.env.SMOKE_API_URL ?? '').replace(/\/+$/, '');
const VERSION = process.env.SMOKE_VERSION;

test('the API is healthy and reports the deployed version', async ({ request }) => {
  const response = await request.get(`${API}/api/health`);
  expect(response.ok()).toBe(true);
  const { data } = (await response.json()) as { data: { status: string; version: string } };
  expect(data.status).toBe('ok');
  if (VERSION) expect(data.version.startsWith(VERSION)).toBe(true);
});

test('production settings: no Swagger, server runs off', async ({ request }) => {
  expect((await request.get(`${API}/swagger/v1/swagger.json`)).status()).toBe(404);
  const availability = await request.get(`${API}/api/runs/availability`);
  expect(((await availability.json()) as { data: { enabled: boolean } }).data.enabled).toBe(false);
});

test('the web app loads with its security headers and CSP', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.ok()).toBe(true);
  const headers = response?.headers() ?? {};
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(headers['strict-transport-security']).toBeTruthy();
  expect(headers['x-content-type-options']).toBe('nosniff');
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute(
    'content',
    /connect-src/
  );
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
});

test('a client route deep-links to the app', async ({ page }) => {
  const response = await page.goto('/legal/privacy');
  expect(response?.ok()).toBe(true);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('the library opens, and a Public asset opens when there is one', async ({ page }) => {
  await page.goto('/library/components');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const assets = page.getByRole('main').locator('a[href^="/assets/"]');
  if ((await assets.count()) === 0) return;
  const name = (await assets.first().textContent()) ?? '';
  await assets.first().click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
});

test('sign-in refuses an unknown user', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('User name').fill('smoke-test-nobody');
  await page.getByLabel('Password').fill('not-a-real-password-1');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).not.toBeEmpty();
  await expect(page).toHaveURL(/\/login/);
});
