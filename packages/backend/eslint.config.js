import baseConfig from '../../eslint.config.js';

/** @type {import('eslint').Linter.Config[]} */
export default [
  ...baseConfig,
  {
    rules: {
      // Backend-specific rules
      'no-console': 'off', // Backend uses console for logging
    },
  },
];
