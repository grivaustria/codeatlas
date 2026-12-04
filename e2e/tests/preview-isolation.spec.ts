import { expect, test } from '@playwright/test';
import { ownerApi, seedScratch } from '../helpers/api';
import { signIn } from '../helpers/login';
import { snap } from '../helpers/screenshot';

const SUITE = 'preview-isolation';

// The Phase 4 escape test (security.md, R-05): preview code runs on the bundler's own origin and cannot reach the
// app's document, storage or tokens. Needs the hosted Sandpack bundler (internet), as in production.
const PROBE = `
const tryRead = (read: () => unknown) => {
  try {
    return String(read());
  } catch {
    return 'BLOCKED';
  }
};
const parentDocument = tryRead(() => window.parent.document.title);
const parentStorage = tryRead(() => window.parent.sessionStorage.length);
const parentLocal = tryRead(() => window.parent.localStorage.length);

export default function Probe() {
  return <p>{\`origin=\${window.location.origin} document=\${parentDocument} session=\${parentStorage} local=\${parentLocal}\`}</p>;
}
`;

test('preview code cannot read the app that shows it', async ({ page }, testInfo) => {
  const api = await ownerApi();
  const uid = await seedScratch(api, `E2E Probe ${Date.now().toString(36)}`, 'react-ts', [
    { path: 'preview.tsx', content: PROBE },
  ]);
  await api.dispose();
  await signIn(page);
  await page.goto(`/scratch/${uid}`);

  const frame = page.getByTitle('Sandpack Preview').contentFrame();
  const report = frame.getByText(/^origin=/);
  await expect(report).toBeVisible({ timeout: 90_000 });
  const text = (await report.textContent()) ?? '';
  await snap(page, testInfo, SUITE, '01-probe-result');

  const origin = /origin=(\S+)/.exec(text)?.[1] ?? '';
  expect(origin).not.toBe(new URL(page.url()).origin);
  expect(text).toContain('document=BLOCKED');
  expect(text).toContain('session=BLOCKED');
  expect(text).toContain('local=BLOCKED');
});
