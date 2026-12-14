import { expect, test } from '@playwright/test';
import { ownerApi, seedComponent } from '../helpers/api';
import { signIn } from '../helpers/login';
import { snap } from '../helpers/screenshot';

const SUITE = 'preview-frame';

// The asset page's live preview, on the hosted Sandpack bundler (internet), as in production.
const PREVIEW = `
console.warn('%s has %d items', 'Cart', 3);

export default function Preview() {
  return <p>Preview ready</p>;
}
`;

test('the preview fills its box and the console fills in format placeholders', async ({
  page,
}, testInfo) => {
  const api = await ownerApi();
  const asset = await seedComponent(api, `E2E Frame ${Date.now().toString(36)}`, [
    { path: 'preview.tsx', content: PREVIEW },
  ]);
  await api.dispose();
  await signIn(page);
  await page.goto(`/assets/${asset.slug}?tab=preview`);

  const iframe = page.getByTitle('Sandpack Preview');
  await expect(iframe.contentFrame().getByText('Preview ready')).toBeVisible({ timeout: 90_000 });
  await snap(page, testInfo, SUITE, '01-preview-ready');

  // The frame takes the whole preview box, not Sandpack's 160 px minimum.
  const box = await page.getByTestId('preview-viewport').boundingBox();
  const frame = await iframe.boundingBox();
  expect(box && frame).toBeTruthy();
  expect(frame!.height).toBeGreaterThanOrEqual(box!.height - 2);

  // printf-style placeholders are filled in, as a browser console shows them.
  await expect(page.getByRole('region', { name: 'Console' })).toContainText('Cart has 3 items');
});
