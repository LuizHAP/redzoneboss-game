module.exports = {
  forbidden: [
    {
      name: 'no-circular-deps',
      comment: 'Prevent circular dependencies',
      severity: 'error',
      from: {},
      to: {
        circular: true,
      },
    },
    {
      name: 'no-backend-to-frontend',
      comment: 'Backend must not depend on frontend',
      severity: 'error',
      from: { path: 'packages\\/backend\\/src' },
      to: { path: 'packages\\/frontend\\/src' },
    },
  ],
  options: {
    enhancedResolveOptions: {
      extensions: ['.ts', '.tsx', '.js', '.jsx'],
    },
    doNotFollow: 'node_modules',
  },
};
