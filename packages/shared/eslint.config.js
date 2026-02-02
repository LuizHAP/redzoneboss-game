import baseConfig from '../../eslint.config.js';

/** @type {import('eslint').Linter.Config[]} */
export default [
  ...baseConfig,
  {
    rules: {
      // Shared package has strictest rules (no side effects)
      '@typescript-eslint/no-explicit-any': 'error', // No `any` allowed
    },
  },
];
