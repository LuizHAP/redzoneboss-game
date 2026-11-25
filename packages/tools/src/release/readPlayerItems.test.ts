import { describe, expect, it } from 'vitest';

import { readPlayerItems } from './readPlayerItems';
import { createFakeReleaseDeps } from './testing/fakeReleaseDeps';
import type { Change } from './types';

const sha = (letter: string) => letter.repeat(40);
const spec = (title: string, header = '') =>
  `# Feature Specification: ${title}\n\n**Status**: Draft\n${header}\n## Summary\n\ntext\n`;

function change(letter: string, addedSpecs: string[] = []): Change {
  return {
    sha: sha(letter),
    number: 1,
    title: 'RED-9: Título em português',
    level: 'minor',
    addedSpecs,
  };
}

function world(adds: Record<string, Record<string, string>>) {
  return createFakeReleaseDeps({
    history: Object.entries(adds).map(([letter, files]) => ({
      sha: sha(letter),
      subject: 's',
      adds: files,
    })),
  }).deps;
}

describe('readPlayerItems', () => {
  it('turns an added spec into an item with its English title', async () => {
    const deps = world({ a: { 'specs/001-x/spec.md': spec('League leaders') } });

    expect(await readPlayerItems(deps, [change('a', ['specs/001-x/spec.md'])])).toEqual({
      titles: ['League leaders'],
      fixes: false,
    });
  });

  it('gives the fixes line for a change that adds no spec', async () => {
    const deps = world({ a: {} });

    expect(await readPlayerItems(deps, [change('a')])).toEqual({ titles: [], fixes: true });
  });

  it('leaves out an opted-out spec and counts its change toward the fixes line', async () => {
    const deps = world({
      a: { 'specs/002-tools/spec.md': spec('Tooling', '\n**Player notes**: none\n') },
    });

    expect(await readPlayerItems(deps, [change('a', ['specs/002-tools/spec.md'])])).toEqual({
      titles: [],
      fixes: true,
    });
  });

  it('falls back to the fixes line when the spec has no title', async () => {
    const deps = world({ a: { 'specs/003-x/spec.md': 'no title here\n' } });

    expect(await readPlayerItems(deps, [change('a', ['specs/003-x/spec.md'])])).toEqual({
      titles: [],
      fixes: true,
    });
  });

  it('counts a path added by two changes once and keeps commit order', async () => {
    const deps = world({
      a: { 'specs/001-x/spec.md': spec('First'), 'specs/002-y/spec.md': spec('Second') },
      b: {},
    });

    const items = await readPlayerItems(deps, [
      change('a', ['specs/001-x/spec.md', 'specs/002-y/spec.md']),
      change('b', ['specs/001-x/spec.md']),
    ]);

    expect(items).toEqual({ titles: ['First', 'Second'], fixes: false });
  });

  it('adds the fixes line next to titles when another change gave none', async () => {
    const deps = world({ a: { 'specs/001-x/spec.md': spec('First') }, b: {} });

    const items = await readPlayerItems(deps, [change('a', ['specs/001-x/spec.md']), change('b')]);

    expect(items).toEqual({ titles: ['First'], fixes: true });
  });

  it('never carries a number, a key or a pull request title', async () => {
    const deps = world({ a: { 'specs/001-x/spec.md': spec('First') } });

    const { titles } = await readPlayerItems(deps, [change('a', ['specs/001-x/spec.md'])]);

    expect(titles.join(' ')).not.toMatch(/RED-|#\d|Título/);
  });
});
