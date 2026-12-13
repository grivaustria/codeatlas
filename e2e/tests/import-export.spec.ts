import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { signIn } from '../helpers/login';
import { snap } from '../helpers/screenshot';

const SUITE = 'import-export';
const run = Date.now().toString(36);
const fileName = `e2e-format-size-${run}.ts`;

const previewAndImport = async (
  page: Page,
  files: { name: string; mimeType: string; buffer: Buffer }[]
) => {
  await page.goto('/import');
  await page.getByLabel('Choose files or drop them here').setInputFiles(files);
  await page.getByRole('button', { name: 'Preview import' }).click();
  return page.getByRole('button', { name: /^Import \d+ assets?$/ });
};

test.describe.serial('Import and export', () => {
  let assetName = '';
  let assetUrl = '';
  let zipPath = '';

  test('imports a source file after a preview and a confirm step', async ({ page }, testInfo) => {
    await signIn(page);
    const confirm = await previewAndImport(page, [
      {
        name: fileName,
        mimeType: 'text/plain',
        buffer: Buffer.from('export const formatSize = (bytes: number) => `${bytes} B`;\n'),
      },
    ]);
    await expect(confirm).toBeEnabled();
    await snap(page, testInfo, SUITE, '01-preview');
    await confirm.click();

    const status = page.getByRole('status').filter({ hasText: 'Imported 1 asset' });
    await expect(status).toBeVisible();
    await snap(page, testInfo, SUITE, '02-imported');
    const link = page.getByRole('main').getByRole('listitem').getByRole('link').first();
    assetName = (await link.textContent()) ?? '';
    await link.click();
    await expect(page.getByRole('heading', { level: 1, name: assetName })).toBeVisible();
    assetUrl = new URL(page.url()).pathname;
  });

  test('exports the asset as a ZIP that imports again', async ({ page }, testInfo) => {
    await signIn(page);
    await page.goto(assetUrl);
    await expect(page.getByRole('heading', { level: 1, name: assetName })).toBeVisible();

    await page.getByRole('button', { name: 'Download', exact: true }).click();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name: 'Source (ZIP)' }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.zip$/);
    zipPath = testInfo.outputPath(download.suggestedFilename());
    await download.saveAs(zipPath);
    await snap(page, testInfo, SUITE, '03-exported');

    const confirm = await previewAndImport(page, [
      {
        name: download.suggestedFilename(),
        mimeType: 'application/zip',
        buffer: readFileSync(zipPath),
      },
    ]);
    await expect(page.getByText(assetName).first()).toBeVisible();
    await expect(confirm).toBeVisible();
    await snap(page, testInfo, SUITE, '04-round-trip-preview');
  });
});
