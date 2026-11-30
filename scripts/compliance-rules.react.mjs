/* eslint-disable -- AI harness file, owned by the kit: checked by the kit selftest, not by this project's ESLint config. */
// React + TanStack Query pack rules. IDs match .claude/skills/compliance-audit/checks-react.md.
// Assumes the layout in docs/ai/05-recipes.md: src/api/<group>/<module>/ (5-file split), src/pages/, src/test/,
// a shared client in src/api/client.ts and shared components in src/components/. Adjust the paths below to your repo.
// Enable it in scripts/harness.config.json → compliance.rules: ["scripts/compliance-rules.mjs", "scripts/compliance-rules.react.mjs"].

const CLIENT = 'src/api/client.ts';

export default () => {
  const isCode = (p) => /\.tsx?$/.test(p);
  const isTest = (p) => /\.test\.tsx?$/.test(p);
  const under = (...dirs) => (p) => dirs.some((d) => p.startsWith(d));
  const except = (...paths) => (p) => !paths.some((x) => p.startsWith(x));
  const both = (...fns) => (p) => fns.every((f) => f(p));

  const line = [
    { id: 'A3', level: 'violation', applies: (p) => p.startsWith('src/api/') && p.endsWith('.api.ts'), re: /apiClient\.(get|post|put|patch|delete)(<[^>]*>)?\(\s*['"`]\//, msg: 'Hardcoded endpoint path → use @/constants/endpoints' },
    { id: 'A9', level: 'violation', applies: both(isCode, except(CLIENT), (p) => !isTest(p)), re: /(?<![\w.])fetch\(|\baxios\b/, msg: 'Raw fetch/axios → use the shared apiClient' },
    { id: 'A10', level: 'violation', applies: isCode, re: /\bfetchAllPages\b/, skip: /(function|const)\s+fetchAllPages\b/, msg: 'fetchAllPages in new code → server paging or a picker query' },
    { id: 'B4', level: 'violation', applies: both(isCode, except('src/components/shared/data-table')), when: (c) => /\bserverSearch\b/.test(c.text), re: /\bsearchFields\b/, msg: 'searchFields alongside serverSearch' },
    { id: 'B8', level: 'violation', applies: under('src/pages/'), re: /key:\s*['"]isActive['"]/, msg: "Status column → key: 'isActiveLabel'" },
    { id: 'B12', level: 'violation', applies: isCode, re: /setSearchParams\(\s*\{\s*\}\s*\)/, msg: 'setSearchParams({}) wipes params → useUpdateSearchParams' },
    { id: 'C7', level: 'violation', applies: both(isCode, except('src/components/shared/input-field/')), re: /\.length\}\s*\//, msg: 'Hand-rolled character counter → InputField' },
    { id: 'D4', level: 'violation', applies: isCode, re: /\.at\(/, msg: '.at() needs lib ES2022 → arr[arr.length - 1] (remove this rule if your tsconfig lib is ES2022+)' },
    { id: 'D7', level: 'violation', applies: both(isCode, except('src/components/ui/')), re: /from\s+['"]react-icons/, msg: 'New react-icons import → the guideline icon library' },
    { id: 'D8', level: 'violation', applies: (p) => p.endsWith('.tsx'), re: /(^|[\s'"`])dark:/, msg: 'New dark: class (remove this rule if the app supports dark mode)' },
    { id: 'D9', level: 'violation', applies: isCode, re: /-\[var\(--/, msg: 'Non-canonical Tailwind → bg-(--x)' },
    { id: 'D11', level: 'violation', applies: under('src/pages/'), re: /\b(useQuery|useInfiniteQuery|useMutation)\(/, msg: 'Data hook in a page → hook in src/api/<module>/' },
    { id: 'D13', level: 'violation', applies: under('src/pages/'), re: /<svg[\s>]/, msg: 'Inline <svg> → icon component' },
    { id: 'E3', level: 'review', applies: isTest, re: /vi\.mock\(\s*['"](?!@\/api\/client['"])/, msg: 'Mock other than @/api/client: Layout only, else a one-line reason' },
  ];

  const file = [
    { id: 'D10', level: 'violation', applies: (p) => p.endsWith('.css') && !p.startsWith('src/index.css'), check: (c) => (c.isNew ? 'New .css file → Tailwind utilities' : null) },
    { id: 'Files', level: 'violation', check: (c) => (c.isNew && !/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(c.name) ? 'File name not kebab-case' : null) },
    { id: 'D6', level: 'violation', check: (c) => (c.isNew && ['list.tsx', 'form.tsx', 'table.tsx', 'board.tsx', 'modal.tsx'].includes(c.name) && !c.path.includes('/modals/') ? 'Bare-generic file name' : null) },
    { id: 'D12', level: 'violation', applies: under('src/data/'), check: (c) => (c.isNew && !c.name.startsWith('dummy-') ? 'Dummy data file → dummy-* name' : null) },
    { id: 'E5', level: 'violation', applies: isTest, check: (c) => (c.isNew && !c.path.startsWith('src/test/') ? 'Test outside src/test/<module>/<feature>/' : null) },
    { id: 'E4', level: 'review', applies: isTest, check: (c) => (c.isNew && !/getByRole|getByLabelText|getByPlaceholderText|findByRole/.test(c.text) ? 'No role/label queries' : null) },
  ];

  const structural = (p) =>
    (p.startsWith('src/api/') && /\.(api|keys|queries|mutations|types)\.ts$|\/index\.ts$/.test(p)) ||
    (p.startsWith('src/pages/') && (/\/index\.tsx$|-list\.tsx$/.test(p) || p.includes('/modals/')));

  return { line, file, structural };
};
