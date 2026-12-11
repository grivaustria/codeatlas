import type { Page, TestInfo } from '@playwright/test';

/**
 * Full-page evidence for one step: e2e/screenshots/<suite>/<project>/<step>.png. Committed, so the footer (it names the
 * operator, D-55) is masked: screenshots carry fictional data only.
 */
export const snap = async (page: Page, testInfo: TestInfo, suite: string, step: string) => {
  await page.screenshot({
    path: `e2e/screenshots/${suite}/${testInfo.project.name}/${step}.png`,
    fullPage: true,
    animations: 'disabled',
    mask: [page.getByRole('contentinfo')],
  });
};
