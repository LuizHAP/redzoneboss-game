import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { build } from 'esbuild';

export const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

// The workspace packages publish TypeScript source, which plain Node cannot load, so they are
// bundled in.
// Every other dependency stays external and is installed on the host, as it is in development.
const SOURCE_PACKAGES = [
  '@endzone/database',
  '@endzone/engine',
  '@endzone/league',
  '@endzone/shared',
];

function externalPackages(): string[] {
  const manifest = JSON.parse(fs.readFileSync(path.join(BACKEND_ROOT, 'package.json'), 'utf8')) as {
    dependencies: Record<string, string>;
  };
  return Object.keys(manifest.dependencies)
    .filter((name) => !SOURCE_PACKAGES.includes(name))
    .flatMap((name) => [name, `${name}/*`]);
}

export async function bundleServer(outfile: string): Promise<void> {
  await build({
    absWorkingDir: BACKEND_ROOT,
    entryPoints: ['src/server.ts'],
    outfile,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node24',
    sourcemap: true,
    external: externalPackages(),
    logLevel: 'warning',
  });
}
