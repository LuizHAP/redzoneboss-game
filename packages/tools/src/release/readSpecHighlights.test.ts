import { describe, expect, it } from 'vitest';

import { readSpecHighlights } from './readSpecHighlights';
import { createFakeReleaseDeps } from './testing/fakeReleaseDeps';
import type { Change } from './types';

const sha = (letter: string) => letter.repeat(40);
const spec = (header = '') =>
  `# Feature Specification: Título\n\n**Status**: Draft\n${header}\n## Summary\n\ntext\n`;
const marked = (headline: string, sentence = 'Frase.') =>
  spec(`**Home highlight**: ${headline} — ${sentence}`);

function change(letter: string, addedSpecs: string[] = []): Change {
  return { sha: sha(letter), number: 1, title: 'RED-9: x', level: 'minor', addedSpecs };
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

describe('readSpecHighlights', () => {
  it('turns an added spec with a valid line into a highlight', async () => {
    const deps = world({ a: { 'specs/001-x/spec.md': marked('Um') } });

    expect(await readSpecHighlights(deps, [change('a', ['specs/001-x/spec.md'])])).toEqual({
      highlights: [{ headline: 'Um', sentence: 'Frase.' }],
      skipped: [],
    });
  });

  it('gives the highlights of two specs in one change and of two changes in commit order', async () => {
    const deps = world({
      a: { 'specs/001-x/spec.md': marked('Um'), 'specs/002-y/spec.md': marked('Dois') },
      b: { 'specs/003-z/spec.md': marked('Três') },
    });

    const { highlights } = await readSpecHighlights(deps, [
      change('a', ['specs/001-x/spec.md', 'specs/002-y/spec.md']),
      change('b', ['specs/003-z/spec.md']),
    ]);

    expect(highlights.map(({ headline }) => headline)).toEqual(['Um', 'Dois', 'Três']);
  });

  it('counts a path added by two changes once', async () => {
    const deps = world({ a: { 'specs/001-x/spec.md': marked('Um') }, b: {} });

    const { highlights } = await readSpecHighlights(deps, [
      change('a', ['specs/001-x/spec.md']),
      change('b', ['specs/001-x/spec.md']),
    ]);

    expect(highlights).toHaveLength(1);
  });

  it('adds none for a change whose added specs are empty, even when an old spec has the line', async () => {
    const deps = world({ a: { 'specs/001-x/spec.md': marked('Velho') }, b: {} });

    expect(await readSpecHighlights(deps, [change('b')])).toEqual({
      highlights: [],
      skipped: [],
    });
  });

  it('names a refused line with its path and reason and adds no highlight', async () => {
    const deps = world({ a: { 'specs/001-x/spec.md': spec('**Home highlight**: sem separador') } });

    expect(await readSpecHighlights(deps, [change('a', ['specs/001-x/spec.md'])])).toEqual({
      highlights: [],
      skipped: [
        {
          path: 'specs/001-x/spec.md',
          reason: 'no " — " between the headline and the sentence',
        },
      ],
    });
  });

  it('adds nothing for a spec with no line, and ignores the Player notes opt-out', async () => {
    const deps = world({
      a: {
        'specs/001-x/spec.md': spec(),
        'specs/002-y/spec.md': spec(
          '**Player notes**: none\n**Home highlight**: Ferramenta — Frase.'
        ),
      },
    });

    const result = await readSpecHighlights(deps, [
      change('a', ['specs/001-x/spec.md', 'specs/002-y/spec.md']),
    ]);

    expect(result).toEqual({
      highlights: [{ headline: 'Ferramenta', sentence: 'Frase.' }],
      skipped: [],
    });
  });
});
