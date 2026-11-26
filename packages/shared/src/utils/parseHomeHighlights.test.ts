import { describe, expect, it } from 'vitest';

import { formatReleaseBody } from './formatReleaseBody';
import { parseHomeHighlights } from './parseHomeHighlights';
import { parseReleaseBody } from './parseReleaseBody';
import type { HomeHighlight, ReleaseBodyInput } from '../types/releaseNotes';

function bodyWith(homeHighlights: HomeHighlight[], playerItems = ['A feature']): string {
  const input: ReleaseBodyInput = {
    version: '1.5.0',
    tag: 'v1.5.0',
    previousTag: undefined,
    deployedAt: '2026-11-25T14:03:00Z',
    commit: 'a'.repeat(40),
    repository: 'o/r',
    address: undefined,
    changes: [],
    earlierHistoryNotCovered: false,
    playerItems,
    homeHighlights,
  };
  return formatReleaseBody(input);
}

const pair = (headline: string, sentence: string) => ({ headline, sentence });

describe('parseHomeHighlights', () => {
  it('gives back what formatReleaseBody wrote, in order', () => {
    const list = [pair('Líderes', 'Clique em um nome.'), pair('Extra point', 'Bloqueado.')];

    expect(parseHomeHighlights(bodyWith(list))).toEqual(list);
  });

  it('splits at the first separator, so a sentence may contain one', () => {
    const list = [pair('Título', 'Antes — depois — fim')];

    expect(parseHomeHighlights(bodyWith(list))).toEqual(list);
  });

  it('returns markup and emphasis as text', () => {
    const list = [pair('<script>x</script>', '**x**')];

    expect(parseHomeHighlights(bodyWith(list))).toEqual(list);
  });

  it('skips a bullet with no separator or an empty part and keeps the others', () => {
    const body = [
      '## Home highlights',
      '',
      '- sem separador',
      '-  — só a frase',
      '- só o título — ',
      '- Bom — Frase',
    ].join('\n');

    expect(parseHomeHighlights(body)).toEqual([pair('Bom', 'Frase')]);
  });

  it('reads CRLF lines', () => {
    expect(parseHomeHighlights('## Home highlights\r\n\r\n- A — B\r\n- C — D\r\n')).toEqual([
      pair('A', 'B'),
      pair('C', 'D'),
    ]);
  });

  it('gives none for a body with no section', () => {
    expect(parseHomeHighlights(bodyWith([]))).toEqual([]);
    expect(parseHomeHighlights('')).toEqual([]);
  });

  it('still reads the highlights when For players is unreadable', () => {
    const body = ['## Deploy', '', '## For players', '', '## Home highlights', '', '- A — B'].join(
      '\n'
    );

    expect(parseHomeHighlights(body)).toEqual([pair('A', 'B')]);
  });

  it('ignores text outside the section, non-bullet lines and notes', () => {
    const body = [
      '- Fora — Da seção',
      '## Home highlights',
      '',
      'nota escrita à mão',
      '- A — B',
      '',
      '## Notes',
      '- C — D',
    ].join('\n');

    expect(parseHomeHighlights(body)).toEqual([pair('A', 'B')]);
  });

  it('leaves the About reader with the same value with and without the section', () => {
    const without = parseReleaseBody(bodyWith([]));

    expect(without).toBeDefined();
    expect(parseReleaseBody(bodyWith([pair('A', 'B')]))).toEqual(without);
  });
});
