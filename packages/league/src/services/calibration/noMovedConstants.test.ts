import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CALIBRATION_GROUP_KEYS } from '@endzone/shared/types/calibration';
import { describe, expect, it } from 'vitest';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return entry.name.endsWith('.ts') && !entry.name.includes('.test.') ? [full] : [];
  });
}

// A game plays with the calibration it was handed; a read of the default straight from the
// constants would ignore what the database holds
describe('the league and the calibration', () => {
  it('reads no tuning group from the constants file', () => {
    const imports =
      /import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*'@endzone\/shared\/constants\/nfl\.constants'/g;
    const offenders = sourceFiles(SRC).flatMap((file) => {
      const text = fs.readFileSync(file, 'utf8');
      return [...text.matchAll(imports)].flatMap((match) =>
        match[1]!
          .split(',')
          .map((name) => name.trim().split(/\s+as\s+/)[0]!)
          .filter((name) => (CALIBRATION_GROUP_KEYS as readonly string[]).includes(name))
          .map((name) => `${path.relative(SRC, file)}: ${name}`)
      );
    });

    expect(offenders).toEqual([]);
  });
});
