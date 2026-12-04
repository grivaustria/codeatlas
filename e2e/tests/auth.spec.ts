import { expect, test } from '@playwright/test';
import { fillSignIn, signIn, signOut } from '../helpers/login';
import { snap } from '../helpers/screenshot';

const SUITE = 'auth';

test.describe('Sign-in', () => {
  test('the sign-in page renders', async ({ page }, testInfo) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await expect(page.getByLabel('User name')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    await snap(page, testInfo, SUITE, '01-sign-in-page');
  });

  test('empty fields are explained before anything is sent', async ({ page }, testInfo) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.locator('[aria-invalid="true"]').first()).toBeVisible();
    await snap(page, testInfo, SUITE, '02-empty-fields');
  });

  test('an unknown user is refused', async ({ page }, testInfo) => {
    // Never a real account (06-e2e.md §4.3): a user name that does not exist.
    await fillSignIn(page, 'nobody-e2e', 'not-the-password-1');
    const alert = page.getByRole('alert');
    await expect(alert).toBeVisible();
    await expect(alert).not.toBeEmpty();
    await expect(page).toHaveURL(/\/login/);
    await snap(page, testInfo, SUITE, '03-unknown-user');
  });

  test('the owner signs in and out', async ({ page }, testInfo) => {
    await signIn(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    await expect(page.getByText('Loading the library…')).toHaveCount(0);
    await snap(page, testInfo, SUITE, '04-signed-in');
    await signOut(page);
    await snap(page, testInfo, SUITE, '05-signed-out');
  });
});
