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
    /* No backend-to-frontend dependencies */
    {
      name: 'no-backend-to-frontend',
      severity: 'error',
      comment: 'Backend cannot depend on frontend',
      from: {
        path: 'packages/backend',
      },
      to: {
        path: 'packages/frontend',
      },
    },
  ],
  options: {
    /* Don't follow these dependency paths */
    doNotFollow: 'node_modules',
  },
};
