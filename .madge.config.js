module.exports = {
  baseDir: '.',
  dependencies: true,
  dependencyLinks: true,
  title: 'Endzone Simulator Dependency Graph',
  layout: 'dot',
  fontName: 'Arial',
  fontSize: '12pt',
  backgroundColor: '#ffffff',
  nodeShape: 'box',
  // Focus on specific packages for detailed graphs
  // Exclude node_modules and dist
  exclude: [/node_modules/, /dist/, /\.test\./],
  // TypeScript files
  extensions: ['.ts', '.tsx'],
  tsConfig: ['packages/frontend/tsconfig.json', 'packages/backend/tsconfig.json'],
};
