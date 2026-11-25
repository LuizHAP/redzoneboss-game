import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { parseSpecHeader } from './parseSpecHeader';

const spec = (header: string) =>
  `# Feature Specification: Player pages\n\n${header}\n\n## Summary\n\ntext\n`;

describe('parseSpecHeader', () => {
  it('takes the title from the first line', () => {
    expect(parseSpecHeader(spec('**Status**: Draft'))).toEqual({
      title: 'Player pages',
      optedOut: false,
    });
  });

  it.each(['', '# Something else: x\n\n## Body', '# Feature Specification:   \n\n## Body'])(
    'finds no title in %j',
    (text) => {
      expect(parseSpecHeader(text).title).toBeUndefined();
    }
  );

  it.each(['**Player notes**: none', '**Player notes**: None', '**Player notes**: NONE   '])(
    'opts out with %j',
    (line) => {
      expect(parseSpecHeader(spec(line)).optedOut).toBe(true);
    }
  );

  it('does not opt out from the same text in a comment, after a heading or with another value', () => {
    expect(parseSpecHeader(spec('<!-- **Player notes**: none -->')).optedOut).toBe(false);
    expect(parseSpecHeader(spec('<!--\n**Player notes**: none\n-->')).optedOut).toBe(false);
    expect(parseSpecHeader(spec('**Player notes**: all')).optedOut).toBe(false);
    expect(
      parseSpecHeader('# Feature Specification: X\n\n## Summary\n\n**Player notes**: none\n')
        .optedOut
    ).toBe(false);
  });

  it("does not opt a new spec out through the template override's guidance", () => {
    const template = readFileSync(
      path.resolve(__dirname, '../../../../.specify/templates/overrides/spec-template.md'),
      'utf8'
    );

    expect(template).toContain('Player notes');
    expect(parseSpecHeader(template).optedOut).toBe(false);
  });
});
