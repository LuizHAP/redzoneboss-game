import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { parseHomeHighlight } from './parseHomeHighlight';

const spec = (header: string) =>
  `# Feature Specification: Player pages\n\n${header}\n\n## Summary\n\ntext\n`;
const line = (rest: string) => spec(`**Home highlight**: ${rest}`);
const highlight = (headline: string, sentence: string) => ({
  kind: 'highlight',
  highlight: { headline, sentence },
});
const invalid = (reason: string) => ({ kind: 'invalid', reason });

describe('parseHomeHighlight', () => {
  it('gives none with no line, in a comment, or after the first heading', () => {
    expect(parseHomeHighlight(spec('**Status**: Draft'))).toEqual({ kind: 'none' });
    expect(parseHomeHighlight(spec('<!-- **Home highlight**: A — B -->'))).toEqual({
      kind: 'none',
    });
    expect(parseHomeHighlight(spec('<!--\n**Home highlight**: A — B\n-->'))).toEqual({
      kind: 'none',
    });
    expect(
      parseHomeHighlight('# Feature Specification: X\n\n## Summary\n\n**Home highlight**: A — B\n')
    ).toEqual({ kind: 'none' });
  });

  it('gives the trimmed pair for a valid line, whatever the label case', () => {
    expect(parseHomeHighlight(line('  Líderes abrem  —  Clique no nome.  '))).toEqual(
      highlight('Líderes abrem', 'Clique no nome.')
    );
    expect(parseHomeHighlight(spec('**HOME HIGHLIGHT**: A — B'))).toEqual(highlight('A', 'B'));
  });

  it.each([
    ['', 'the line is empty'],
    ['   ', 'the line is empty'],
    ['só um texto', 'no " — " between the headline and the sentence'],
    ['— B', 'the headline is empty'],
    ['A —', 'the sentence is empty'],
    [`${'a'.repeat(41)} — B`, 'the headline has 41 characters, the limit is 40'],
    [`A — ${'b'.repeat(141)}`, 'the sentence has 141 characters, the limit is 140'],
    [`${'a'.repeat(47)} — ${'b'.repeat(151)}`, 'the headline has 47 characters, the limit is 40'],
  ])('refuses %j', (rest, reason) => {
    expect(parseHomeHighlight(line(rest))).toEqual(invalid(reason));
  });

  it('accepts 40 and 140 characters', () => {
    expect(parseHomeHighlight(line(`${'a'.repeat(40)} — ${'b'.repeat(140)}`))).toEqual(
      highlight('a'.repeat(40), 'b'.repeat(140))
    );
  });

  it('counts characters as a reader sees them', () => {
    expect(parseHomeHighlight(line(`${'é'.repeat(39)}😀 — B`))).toEqual(
      highlight(`${'é'.repeat(39)}😀`, 'B')
    );
    expect(parseHomeHighlight(line(`${'é'.repeat(40)}😀 — B`))).toEqual(
      invalid('the headline has 41 characters, the limit is 40')
    );
  });

  it('lets the first line decide', () => {
    expect(
      parseHomeHighlight(spec('**Home highlight**: A — B\n**Home highlight**: C — D'))
    ).toEqual(highlight('A', 'B'));
    expect(parseHomeHighlight(spec('**Home highlight**: A\n**Home highlight**: C — D'))).toEqual(
      invalid('no " — " between the headline and the sentence')
    );
  });

  it('is independent of the Player notes opt-out', () => {
    expect(parseHomeHighlight(spec('**Player notes**: none\n**Home highlight**: A — B'))).toEqual(
      highlight('A', 'B')
    );
  });

  it('keeps a separator inside the sentence and markup as typed', () => {
    expect(parseHomeHighlight(line('<script>x</script> — **x** — y'))).toEqual(
      highlight('<script>x</script>', '**x** — y')
    );
  });

  it('ignores the spec template override, which names the line, the language and the limits', () => {
    const template = readFileSync(
      path.resolve(__dirname, '../../../../.specify/templates/overrides/spec-template.md'),
      'utf8'
    );

    expect(template).toContain('Home highlight');
    expect(template).toContain('Portuguese');
    expect(template).toContain('40');
    expect(template).toContain('140');
    expect(parseHomeHighlight(template)).toEqual({ kind: 'none' });
  });
});
