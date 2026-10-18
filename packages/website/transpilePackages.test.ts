import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { loadBindings, transform } from 'next/dist/build/swc';
import { beforeAll, describe, expect, it } from 'vitest';

// Next compiles these packages from their sources with SWC, which rejects some TypeScript that
// Vitest's esbuild accepts (a non-null assertion as a destructuring target took the game down).
const SOURCE_PACKAGES = ['database', 'engine', 'league', 'shared'];

function sourcesOf(workspace: string): string[] {
  const src = path.resolve(__dirname, '..', workspace, 'src');
  return readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts') && !file.endsWith('.d.ts'))
    .map((file) => path.join(src, file));
}

async function swcRefusal(file: string): Promise<string | null> {
  try {
    await transform(readFileSync(file, 'utf8'), {
      filename: file,
      jsc: { parser: { syntax: 'typescript' } },
    });
    return null;
  } catch (error) {
    return `${path.relative(path.resolve(__dirname, '..'), file)}: ${String(error).split('\n')[0]}`;
  }
}

describe('the workspace packages Next compiles from source', () => {
  beforeAll(async () => {
    await loadBindings();
  });

  it.each(SOURCE_PACKAGES)("%s parses with Next's compiler", async (workspace) => {
    const refusals = await Promise.all(sourcesOf(workspace).map(swcRefusal));

    expect(refusals.filter((refusal) => refusal !== null)).toEqual([]);
  });
});
