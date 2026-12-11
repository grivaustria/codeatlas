import { expect, test, type Locator } from '@playwright/test';
import { signIn } from '../helpers/login';
import { snap } from '../helpers/screenshot';

const SUITE = 'keyboard';

/** A visible focus indicator: an outline or a ring (box-shadow) on the focused element. */
const hasFocusIndicator = async (locator: Locator) => {
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    const outline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
    return outline || style.boxShadow !== 'none';
  });
};

test.describe('Keyboard', () => {
  test('the first Tab offers a skip link to the page content', async ({ page }, testInfo) => {
    await signIn(page);
    await page.goto('/categories');
    await expect(page.getByRole('button', { name: 'New category' })).toBeVisible();
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await snap(page, testInfo, SUITE, '01-skip-link');
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
    await page.keyboard.press('Tab');
    expect(
      await page.locator('#main').evaluate((main) => main.contains(document.activeElement))
    ).toBe(true);
  });

  test('focused controls show a focus indicator', async ({ page }) => {
    await signIn(page);
    await page.goto('/categories');
    await page.getByRole('button', { name: 'New category' }).focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    const focused = page.getByRole('button', { name: 'New category' });
    await expect(focused).toBeFocused();
    expect(await hasFocusIndicator(focused)).toBe(true);
  });

  test('Ctrl+K opens search with focus inside, and Escape returns to the page', async ({
    page,
  }, testInfo) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    await page.keyboard.press('ControlOrMeta+K');
    const dialog = page.getByRole('dialog', { name: 'Search' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('combobox', { name: 'Search assets and pages' })).toBeFocused();
    await snap(page, testInfo, SUITE, '02-search');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('a dialog keeps focus inside until it closes', async ({ page }, testInfo) => {
    await signIn(page);
    await page.goto('/categories');
    const opener = page.getByRole('button', { name: 'New category' });
    await opener.click();
    const dialog = page.getByRole('dialog', { name: 'New category' });
    await expect(dialog.getByLabel('Name')).toBeFocused();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    }
    await snap(page, testInfo, SUITE, '03-dialog-focus');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });
});
