import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  globalIgnores([
    'dist',
    'node_modules',
    'backend',
    // AI harness kit files: checked by the kit's own selftest, not this project's ESLint config.
    'scripts',
    '.claude',
    'docs/ai',
  ]),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    rules: {
      // AI harness React pack: D2 (type, not interface), D3 (no switch), D5 (no continue),
      // D20 (arrow functions: const fnName = () => {}, not function fnName() {}).
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      'func-style': ['error', 'expression'],
      'prefer-arrow-callback': 'error',
      'no-restricted-syntax': [
        'error',
        { selector: 'SwitchStatement', message: 'Use if with early returns, or a lookup object, instead of switch.' },
        {
          selector: 'VariableDeclarator > FunctionExpression',
          message: 'Use an arrow function: const fnName = () => {}.',
        },
      ],
      'no-continue': 'error',
      // No `any` without a written reason next to an eslint-disable comment.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    // shadcn/ui-style primitives and route files export helpers next to components by design.
    files: ['src/components/ui/**/*.tsx', 'src/routes/**/*.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    // shadcn/ui primitives are copied in as the generator writes them (function declarations); D20 does not apply.
    // src/stores/auth-store.ts is a do-not-touch file (CLAUDE.md §6); it converts when the owner allows the edit.
    files: ['src/components/ui/**/*.tsx', 'src/stores/auth-store.ts'],
    rules: { 'func-style': 'off' },
  },
]);
