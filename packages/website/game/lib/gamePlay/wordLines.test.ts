import type { PathSegment } from '@endzone/shared/types/playPath';
import { describe, expect, it } from 'vitest';

import type { WordPart } from './replayTypes';
import type { FieldHighlight } from './types';
import { wordLineOf } from './wordLines';
import { wordLineText } from './wordLineText';

// ATL at home, CHI away
const lineOf = (highlight: FieldHighlight) => {
  const parts: WordPart[] | undefined = wordLineOf(highlight);
  return parts && wordLineText(parts, (team) => (team === 'home' ? 'ATL' : 'CHI'));
};

const highlight = (
  kind: FieldHighlight['kind'],
  segments: PathSegment[],
  extra: Partial<FieldHighlight> = {}
): FieldHighlight => ({
  kind,
  label: '',
  quarter: 1,
  offenseIsHome: true,
  teamIsHome: true,
  path: { segments },
  ...extra,
});

describe('wordLineOf', () => {
  it('writes a touchdown as the scorer, the play and its yards, and the score, the leader first', () => {
    const pass = highlight(
      'touchdown',
      [
        { kind: 'air', from: 76, to: 96, team: 'offense', caught: true },
        { kind: 'ground', from: 96, to: 100, team: 'offense' },
      ],
      { score: { home: 21, away: 17 } }
    );
    const run = highlight('touchdown', [{ kind: 'ground', from: 82, to: 100, team: 'offense' }], {
      offenseIsHome: false,
      teamIsHome: false,
      score: { home: 21, away: 24 },
    });

    expect(lineOf(pass)).toBe('ATL · 24-YD PASS · ATL 21–17 CHI');
    expect(lineOf(run)).toBe('CHI · 18-YD RUN · CHI 24–21 ATL');
  });

  // A path starts behind the line now, at the quarterback's drop or the handoff
  it("counts a touchdown's yards from the line it was snapped at, not where its path starts", () => {
    const pass = highlight(
      'touchdown',
      [
        { kind: 'air', from: 70, to: 96, team: 'offense', caught: true },
        { kind: 'ground', from: 96, to: 100, team: 'offense' },
      ],
      { score: { home: 21, away: 17 }, snap: { lineOfScrimmage: 76, firstDownMarker: 86 } }
    );

    expect(lineOf(pass)).toBe('ATL · 24-YD PASS · ATL 21–17 CHI');
  });

  it('writes a return touchdown as the return, run to the goal line', () => {
    const pickSix = highlight(
      'return_touchdown',
      [
        { kind: 'air', from: 30, to: 46, team: 'offense', caught: false },
        { kind: 'ground', from: 46, to: -5, team: 'defense' },
      ],
      { label: 'PICK SIX', teamIsHome: false, score: { home: 7, away: 7 } }
    );
    const kickReturn = highlight(
      'return_touchdown',
      [
        { kind: 'kick', from: 35, to: 97, team: 'offense' },
        { kind: 'ground', from: 97, to: -5, team: 'defense' },
      ],
      { label: 'KICK RETURN TD', teamIsHome: false }
    );

    expect(lineOf(pickSix)).toBe('CHI · 46-YD INT RETURN · CHI 7–7 ATL');
    expect(lineOf(kickReturn)).toBe('CHI · 97-YD KICK RETURN');
  });

  it('writes a pick as the team that took it and where its return stopped', () => {
    const pick = (to: number) =>
      highlight(
        'interception',
        [
          { kind: 'air', from: 41, to: 63, team: 'offense', caught: false },
          { kind: 'ground', from: 63, to, team: 'defense' },
        ],
        { teamIsHome: false }
      );

    expect(lineOf(pick(41))).toBe('CHI · RETURN TO ATL 41');
    expect(lineOf(pick(58))).toBe('CHI · RETURN TO CHI 42');
    expect(lineOf(pick(50))).toBe('CHI · RETURN TO MIDFIELD');
  });

  it('writes a fumble as a loose ball, a safety as two points, the quarter as its score', () => {
    expect(lineOf(highlight('fumble', []))).toBe('BALL IS LOOSE');
    expect(
      lineOf(highlight('safety', [], { teamIsHome: false, score: { home: 14, away: 12 } }))
    ).toBe('CHI +2 · ATL 14–12 CHI');
    expect(
      lineOf({
        ...highlight('end_of_quarter', []),
        label: 'END OF Q1',
        score: { home: 3, away: 7 },
      })
    ).toBe('CHI 7 – 3 ATL');
    expect(
      lineOf({
        ...highlight('end_of_quarter', []),
        label: 'END OF Q1',
        score: { home: 7, away: 7 },
      })
    ).toBe('CHI 7 – 7 ATL');
  });

  it('writes no line it has nothing for, nor one for a kick that decides nothing', () => {
    const bare: FieldHighlight = {
      kind: 'touchdown',
      label: 'TOUCHDOWN',
      quarter: 1,
      offenseIsHome: true,
      teamIsHome: true,
    };
    expect(lineOf(bare)).toBeUndefined();
    expect(lineOf(highlight('interception', []))).toBeUndefined();
    expect(lineOf(highlight('end_of_quarter', []))).toBeUndefined();
    expect(
      lineOf(
        highlight('field_goal', [{ kind: 'kick', from: 63, to: 110, team: 'offense' }], {
          score: { home: 3, away: 0 },
        })
      )
    ).toBeUndefined();
  });
});
