module.exports = {
  forbidden: [
    /* No circular dependencies */
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'No circular dependencies allowed',
      from: {},
      to: {
        circular: true,
      },
    },
    /* No tools-to-site dependencies (the site app holds the game) */
    {
      name: 'no-tools-to-site',
      severity: 'error',
      comment: 'The tools workspace cannot depend on the site app',
      from: {
        path: 'packages/tools',
      },
      to: {
        path: 'packages/website',
      },
    },
  ],
  options: {
    /* Don't follow these dependency paths */
    doNotFollow: 'node_modules',
  },
};
