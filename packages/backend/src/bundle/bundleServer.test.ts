import fs from 'node:fs';
import { builtinModules } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { bundleServer } from './bundleServer';

const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dependencies = Object.keys(
  (
    JSON.parse(fs.readFileSync(path.join(BACKEND_ROOT, 'package.json'), 'utf8')) as {
      dependencies: Record<string, string>;
    }
  ).dependencies
);

function packageName(specifier: string): string {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0]!;
}

describe('bundleServer', () => {
  let outDir: string;
  let code: string;

  beforeAll(async () => {
    outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'endzone-bundle-'));
    const outfile = path.join(outDir, 'server.js');
    await bundleServer(outfile);
    code = fs.readFileSync(outfile, 'utf8');
  }, 60_000);

  afterAll(() => {
    fs.rmSync(outDir, { recursive: true, force: true });
  });

  it('leaves only Node built-ins and installed packages as imports, so plain Node can start it', () => {
    const specifiers = [...code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g)].map(
      (match) => match[1]!
    );

    const unresolvable = specifiers.filter(
      (specifier) =>
        !specifier.startsWith('node:') &&
        !builtinModules.includes(specifier) &&
        (specifier.startsWith('.') ||
          specifier.startsWith('@endzone/') ||
          !dependencies.includes(packageName(specifier)))
    );

    expect(specifiers.length).toBeGreaterThan(0);
    expect(unresolvable).toEqual([]);
  });
});
