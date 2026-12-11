import { expect, test, type Page } from '@playwright/test';
import { ownerApi, seedComponent, type SeededAsset } from '../helpers/api';
import { signIn } from '../helpers/login';
import { snap } from '../helpers/screenshot';

const SUITE = 'workspace';
const run = Date.now().toString(36);

/** Replaces a file's code in Monaco (insertText behaves like a paste: no auto-closed brackets). */
const replaceCode = async (page: Page, path: string, code: string) => {
  const name = path.split('/').pop() ?? path;
  await page
    .getByRole('tree', { name: 'Workspace files' })
    .getByRole('button', { name, exact: true })
    .click();
  const editor = page.getByRole('textbox', { name: `Code of ${path}` });
  await expect(editor).toBeAttached({ timeout: 30_000 });
  await editor.focus();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText(code);
};

test.describe.serial('Workspace editor and versions', () => {
  let asset: SeededAsset;

  test.beforeAll(async () => {
    const api = await ownerApi();
    asset = await seedComponent(api, `E2E Workspace Card ${run}`, [
      { path: 'src/card.tsx', content: "export const label = 'original card';\n" },
      { path: 'src/helpers.ts', content: "export const note = 'original helper';\n" },
    ]);
    await api.dispose();
  });

  test('edits two files, saves, and a reload restores them', async ({ page }, testInfo) => {
    await signIn(page);
    await page.goto(`/assets/${asset.slug}`);
    await page.getByRole('link', { name: 'Open in editor' }).click();
    await expect(page.getByRole('tree', { name: 'Workspace files' })).toBeVisible({
      timeout: 30_000,
    });
    await snap(page, testInfo, SUITE, '01-editor-open');

    await replaceCode(page, 'src/card.tsx', "export const label = 'edited card';\n");
    await replaceCode(page, 'src/helpers.ts', "export const note = 'edited helper';\n");
    const tree = page.getByRole('tree', { name: 'Workspace files' });
    await expect(tree.getByText('(unsaved)')).toHaveCount(2);
    await snap(page, testInfo, SUITE, '02-two-files-edited');

    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(tree.getByText('(unsaved)')).toHaveCount(0);
    await page.reload();
    await page
      .getByRole('tree', { name: 'Workspace files' })
      .getByRole('button', { name: 'card.tsx', exact: true })
      .click();
    await expect(page.getByText("'edited card'")).toBeVisible();
    await page
      .getByRole('tree', { name: 'Workspace files' })
      .getByRole('button', { name: 'helpers.ts', exact: true })
      .click();
    await expect(page.getByText("'edited helper'")).toBeVisible();
    await snap(page, testInfo, SUITE, '03-restored-after-reload');
  });

  test('creates a version, compares it and restores the previous one', async ({
    page,
  }, testInfo) => {
    await signIn(page);
    await page.goto(`/assets/${asset.slug}/workspace`);
    await page.getByRole('button', { name: 'Create version…' }).click();
    const dialog = page.getByRole('dialog', { name: 'Create a version' });
    await dialog.getByLabel('What changed?').fill('E2E: edited both files');
    await snap(page, testInfo, SUITE, '04-create-version');
    await dialog.getByRole('button', { name: 'Create version' }).click();
    await expect(dialog).toBeHidden();

    await page.goto(`/assets/${asset.slug}?tab=history`);
    await expect(page.getByText('E2E: edited both files')).toBeVisible();
    await snap(page, testInfo, SUITE, '05-history');

    await page.getByRole('link', { name: 'Compare version 1.1.0 with the current one' }).click();
    await expect(page.getByText("'original card'").first()).toBeVisible();
    await expect(page.getByText("'edited card'").first()).toBeVisible();
    await snap(page, testInfo, SUITE, '06-compare');

    await page.goto(`/assets/${asset.slug}?tab=history`);
    await page.getByRole('button', { name: 'Restore version 1.1.0' }).click();
    const restore = page.getByRole('dialog', { name: 'Restore version 1.1.0' });
    await restore.getByLabel('What changed?').fill('E2E: back to the starting files');
    await restore.getByRole('button', { name: 'Restore' }).click();
    await expect(page.getByText('Restored from 1.1.0')).toBeVisible();
    await snap(page, testInfo, SUITE, '07-restored');
  });
});
