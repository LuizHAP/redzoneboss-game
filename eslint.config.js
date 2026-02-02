import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';
import importPlugin from 'eslint-plugin-import';

/** @type {import('eslint').Linter.Config[]} */
export default [
  // Global ignores
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/*.d.ts',
      '**/routeTree.gen.ts',
      '**/.planning/**',
      '**/coverage/**',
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
        project: ['./tsconfig.base.json', './packages/*/tsconfig.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      '@typescript-eslint': tseslint,
      import: importPlugin,
    },
    rules: {
      // TypeScript-specific rules
      '@typescript-eslint/no-explicit-any': 'warn', // Phase 1: warn, Phase 5: error
      '@typescript-eslint/no-unused-vars': ['error', {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
      }],
      '@typescript-eslint/strict-boolean-expressions': 'warn',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',

      // Import rules for architectural boundaries
      'import/no-cycle': 'error',
      'import/no-duplicates': 'error',
      'import/order': ['error', {
        groups: [
          'builtin',
          'external',
          'internal',
          ['parent', 'sibling'],
          'index',
        ],
        'newlines-between': 'always',
        alphabetize: { order: 'asc', caseInsensitive: true },
      }],

      // Architectural boundaries - STYLE_GUIDE.md compliance
      'no-restricted-imports': ['error', {
        patterns: [{
          group: ['/*/index'],
          message: 'Barrel imports (index.ts re-exports) are forbidden by STYLE_GUIDE.md. Import directly from the component folder: use "@/components/Button/index" instead of "@/components".',
        }],
      }],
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
];
