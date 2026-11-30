/* eslint-disable -- AI harness file, owned by the kit: checked by the kit selftest, not by this project's ESLint config. */
// Screenshots a filled-in test-results-screenshot.html (docs/ai/06-story-to-pr.md §9).
// node docs/ai/templates/test-results-screenshot.cjs <path to @playwright/test> <filled .html> <output .png>
// Run it from a worktree whose node_modules has @playwright/test, e.g.
//   node docs/ai/templates/test-results-screenshot.cjs ./node_modules/@playwright/test filled.html test-results-<hash>.png
// pathToFileURL keeps Windows paths intact; hand-built file:/// strings lose their backslashes.
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.argv[2]);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 908, height: 600 }, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(process.argv[3]).href);
  await page.screenshot({ path: process.argv[4], fullPage: true });
  await browser.close();
})();
