import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ownerApi, seedComponent, seedScratch } from '../helpers/api';
import { signIn } from '../helpers/login';

// Accessibility pass (Phase 8, WCAG 2.1 AA): every route in src/routes/router.tsx, light and dark, as the owner and,
// for what visitors can open, as a visitor. Fails on any violation.
// Excluded: Monaco's editor surface and Sandpack's preview (its frame is another origin that axe cannot enter, and
// its in-page loading overlay is Sandpack's own markup). Their surroundings (toolbar, tree, tabs, panels) are scanned.
const EXCLUDE = ['.monaco-editor', 'iframe', '.sp-preview-container'];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const run = Date.now().toString(36);

type Route = { name: string; path: () => string; visitor?: boolean };

let slug = '';
let publicSlug = '';
let scratchUid = '';

const ROUTES: Route[] = [
  { name: 'dashboard', path: () => '/', visitor: true },
  { name: 'sign-in', path: () => '/login', visitor: true },
  { name: 'account', path: () => '/account' },
  { name: 'library components', path: () => '/library/components', visitor: true },
  { name: 'library utilities', path: () => '/library/utilities', visitor: true },
  { name: 'library hooks', path: () => '/library/hooks', visitor: true },
  { name: 'library snippets', path: () => '/library/snippets', visitor: true },
  { name: 'register asset', path: () => '/assets/new' },
  { name: 'asset detail', path: () => `/assets/${slug}` },
  { name: 'asset history', path: () => `/assets/${slug}?tab=history` },
  { name: 'public asset detail', path: () => `/assets/${publicSlug}`, visitor: true },
  { name: 'edit details', path: () => `/assets/${slug}/edit` },
  { name: 'edit content', path: () => `/assets/${slug}/content` },
  { name: 'version', path: () => `/assets/${slug}/versions/1.0.0` },
  { name: 'compare', path: () => `/assets/${slug}/compare?from=1.0.0&to=current` },
  { name: 'workspace', path: () => `/assets/${slug}/workspace` },
  { name: 'scratch list', path: () => '/scratch' },
  { name: 'scratch workspace', path: () => `/scratch/${scratchUid}` },
  { name: 'import', path: () => '/import' },
  { name: 'categories', path: () => '/categories', visitor: true },
  { name: 'documentation', path: () => '/documentation', visitor: true },
  { name: 'tags', path: () => '/tags' },
  { name: 'settings', path: () => '/settings' },
  { name: 'legal', path: () => '/legal', visitor: true },
  { name: 'legal privacy', path: () => '/legal/privacy', visitor: true },
];

const scan = async (page: Page, path: string) => {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await expect(page.getByText(/^Loading/)).toHaveCount(0, { timeout: 30_000 });
  const builder = new AxeBuilder({ page }).withTags(TAGS);
  EXCLUDE.forEach((selector) => builder.exclude(selector));
  const { violations } = await builder.analyze();
  return violations.map((v) => {
    const nodes = v.nodes.map((n) => `${n.target.join(' ')} → ${n.html.slice(0, 160)}`);
    return `${v.id} (${v.impact}): ${v.help}\n  ${nodes.join('\n  ')}`;
  });
};

test.beforeAll(async () => {
  const api = await ownerApi();
  const asset = await seedComponent(api, `E2E A11y Card ${run}`, [
    { path: 'src/card.tsx', content: 'export const Card = () => null;\n' },
    {
      path: 'preview.tsx',
      content: 'export default function Preview() {\n  return <p>Card</p>;\n}\n',
    },
  ]);
  slug = asset.slug;
  const created = await api.post('/api/assets', {
    data: {
      name: `E2E A11y Public ${run}`,
      summary: 'Fictional public asset for the accessibility pass.',
      typeCode: 'component',
      technologyCode: 'react',
      visibility: 'Public',
      licenseCode: 'mit',
      copyrightHolder: 'Example Owner',
      copyrightYear: 2026,
    },
  });
  publicSlug = ((await created.json()) as { data: { slug: string } }).data.slug;
  scratchUid = await seedScratch(api, `E2E A11y Scratch ${run}`, 'react-ts', [
    {
      path: 'preview.tsx',
      content: 'export default function Preview() {\n  return <p>Scratch</p>;\n}\n',
    },
  ]);
  await api.dispose();
});

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} theme`, () => {
    test.use({ colorScheme: scheme });

    for (const route of ROUTES) {
      test(`owner: ${route.name}`, async ({ page }) => {
        await signIn(page);
        expect(await scan(page, route.path())).toEqual([]);
      });

      if (route.visitor) {
        test(`visitor: ${route.name}`, async ({ page }) => {
          expect(await scan(page, route.path())).toEqual([]);
        });
      }
    }
  });
}
