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
    /* No backend-to-site dependencies (the site app holds the game) */
    {
      name: 'no-backend-to-frontend',
      severity: 'error',
      comment: 'Backend cannot depend on the site app',
      from: {
        path: 'packages/backend',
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
