import { expect, test, type Page } from '@playwright/test';
import { signIn } from '../helpers/login';
import { snap } from '../helpers/screenshot';

const SUITE = 'assets';
const run = Date.now().toString(36);
const publicName = `E2E Public Badge ${run}`;
const privateName = `E2E Private Panel ${run}`;

const register = async (page: Page, name: string, visibility: 'Public' | 'Private') => {
  await page.goto('/assets/new');
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Summary').fill(`${name}: fictional asset made by the E2E suite.`);
  await page.getByLabel('Type').selectOption('component');
  await page.getByLabel('Technology').selectOption('react');
  await page.getByLabel('Visibility').selectOption(visibility);
  if (visibility === 'Public') {
    await page.getByLabel('Licence').selectOption('mit');
    await page.getByLabel('Copyright holder').fill('Example Owner');
    await page.getByLabel('Year').fill('2026');
  }
  await page.getByRole('button', { name: 'Register' }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  return page.url();
};

test.describe.serial('Assets', () => {
  let privateUrl = '';

  test('the owner registers a Public and a Private asset and edits one', async ({
    page,
  }, testInfo) => {
    await signIn(page);
    await register(page, publicName, 'Public');
    await snap(page, testInfo, SUITE, '01-public-registered');
    privateUrl = await register(page, privateName, 'Private');
    await snap(page, testInfo, SUITE, '02-private-registered');

    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Edit details' }).click();
    await page.getByLabel('Summary').fill('Edited by the E2E suite.');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByRole('heading', { level: 1, name: privateName })).toBeVisible();
    await expect(page.getByText('Edited by the E2E suite.')).toBeVisible();
    await snap(page, testInfo, SUITE, '03-private-edited');
  });

  test('a visitor sees the Public asset only', async ({ page }, testInfo) => {
    await page.goto('/library/components');
    await expect(page.getByRole('link', { name: publicName })).toBeVisible();
    await expect(page.getByRole('link', { name: privateName })).toHaveCount(0);
    await snap(page, testInfo, SUITE, '04-visitor-library');

    await page.goto(new URL(privateUrl).pathname);
    const alert = page.getByRole('alert');
    await expect(alert).toBeVisible();
    await expect(alert).not.toBeEmpty();
    await expect(page.getByRole('heading', { level: 1, name: privateName })).toHaveCount(0);
    await snap(page, testInfo, SUITE, '05-visitor-private-not-found');
  });
});
