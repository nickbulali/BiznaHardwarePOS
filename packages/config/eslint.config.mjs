// Shared ESLint flat config. Enforces the dependency direction in AGENTS.md section 3:
//   apps/* -> powersync-schema, printing, ui -> contracts -> domain
//   packages/domain imports nothing from the repo.
// Two rules are needed: `import/no-restricted-paths` catches relative imports across
// folders; `no-restricted-imports` catches workspace package names, which pnpm resolves
// through node_modules symlinks and so never match a folder zone.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import importPlugin from 'eslint-plugin-import';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

const APPS = ['branch-server', 'desktop', 'owner-web'];
const appImports = APPS.map((name) => ({
  group: [name, `${name}/*`],
  message: 'Packages must not import apps.',
}));

function onlyAllow(allowed, message) {
  return {
    group: ['@bizna/*', ...allowed.map((name) => `!@bizna/${name}`)],
    message,
  };
}

const boundaries = [
  {
    files: ['packages/domain/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@bizna/*'], message: 'packages/domain imports nothing from the repo.' },
            ...appImports,
          ],
        },
      ],
    },
  },
  {
    files: ['packages/contracts/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            onlyAllow(['domain'], 'packages/contracts may only import packages/domain.'),
            ...appImports,
          ],
        },
      ],
    },
  },
  {
    files: ['packages/{powersync-schema,printing,ui}/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            onlyAllow(
              ['contracts', 'domain'],
              'This package may only import packages/contracts and packages/domain.',
            ),
            ...appImports,
          ],
        },
      ],
    },
  },
  {
    files: ['packages/test-utils/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: appImports }] },
  },
  {
    files: ['apps/branch-server/**', 'apps/owner-web/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: APPS.map((name) => ({
            group: [name, `${name}/*`],
            message: 'Apps must not import other apps.',
          })),
        },
      ],
    },
  },
  {
    // Desktop may embed the branch server in its main process (standalone mode).
    files: ['apps/desktop/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['owner-web', 'owner-web/*'], message: 'Apps must not import other apps.' },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.{ts,tsx,mjs}'],
    plugins: { import: importPlugin },
    rules: {
      'import/no-relative-packages': 'error',
      'import/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: './packages/domain',
              from: ['./apps', './packages', './supabase'],
              except: ['./domain'],
            },
            {
              target: './packages/contracts',
              from: [
                './apps',
                './packages/powersync-schema',
                './packages/printing',
                './packages/ui',
                './packages/test-utils',
              ],
            },
            { target: './packages', from: './apps' },
            { target: './apps/owner-web', from: ['./apps/branch-server', './apps/desktop'] },
            { target: './apps/branch-server', from: ['./apps/owner-web', './apps/desktop'] },
            { target: './apps/desktop', from: './apps/owner-web' },
          ],
        },
      ],
    },
  },
];

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/out/**',
      '**/release/**',
      '**/coverage/**',
      '**/node_modules/**',
      '**/.turbo/**',
      'supabase/.temp/**',
      'packages/contracts/src/database.types.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    languageOptions: { globals: { ...globals.node } },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    files: ['apps/desktop/src/renderer/**', 'apps/owner-web/**', 'packages/ui/**'],
    languageOptions: { globals: { ...globals.browser } },
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    files: ['scripts/**'],
    rules: { 'no-console': 'off' },
  },
  ...boundaries,
);
