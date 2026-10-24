import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';
import importPlugin from 'eslint-plugin-import';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';

import legacyDebt from './eslint-legacy-debt.json' with { type: 'json' };

/** @type {import('eslint').Linter.Config[]} */
export default [
  // Global ignores
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/*.d.ts',
      '**/routeTree.gen.ts',
      '**/.next/**',
      '**/next-env.d.ts',
      'docs/archive/**',
      '**/coverage/**',
      '.worktrees/**',
    ],
  },

  // Base configuration for all TypeScript files
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: tsparser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        // Do NOT add tsconfig.base.json here. It has no `include`, so it matches every
        // file in the repo and wins the project lookup, supplying type info with no
        // paths/jsx/DOM/moduleResolution. That silently degrades every type to `any`,
        // which makes the type-aware rules below inert. See tsconfig.eslint.json.
        project: ['./packages/*/tsconfig.json', './tsconfig.eslint.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      '@typescript-eslint': tseslint,
      import: importPlugin,
    },
    settings: {
      // `@game/*` and `@admin/*` are the site app's aliases; without this they read as npm scopes.
      'import/internal-regex': '^@(game|admin)/',
    },
    rules: {
      // TypeScript-specific rules
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/strict-boolean-expressions': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',

      // Import rules for architectural boundaries
      'import/no-cycle': 'error',
      'import/no-duplicates': 'error',
      'import/order': [
        'error',
        {
          groups: ['builtin', 'external', ['parent', 'sibling'], 'internal', 'index'],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],

      // Barrel imports: rule disabled; pattern would restrict all @/ imports. Enforce via STYLE_GUIDE.md.
      'no-restricted-imports': 'off',
    },
  },

  // React/JSX specific rules
  {
    files: ['**/*.tsx'],
    rules: {
      'react/react-in-jsx-scope': 'off', // Not needed in React 17+
    },
  },

  // Test files - more lenient rules
  {
    files: ['**/*.test.ts', '**/*.test.tsx', '**/*.spec.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off', // Allow `any` in test mocks
      '@typescript-eslint/no-unused-vars': 'off', // Test utilities may not all be used
    },
  },

  // React hooks + a11y for the React workspaces. Previously lived in
  // packages/frontend/eslint.config.js, which meant the root `npm run lint` that CI
  // runs never applied them.
  {
    files: ['packages/website/**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
      'jsx-a11y': jsxA11y,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.configs.recommended.rules,
    },
  },

  // Legacy debt: one override per rule, exempting only the files that already violated
  // it when the rule was turned on. The lists live in eslint-legacy-debt.json and only
  // ever shrink — a new or renamed file is not in them, so it is held to the rule.
  ...Object.entries(legacyDebt.rules).map(([rule, files]) => ({
    files,
    rules: { [rule]: 'off' },
  })),
];
