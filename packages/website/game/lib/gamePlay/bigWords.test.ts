import { describe, expect, it } from 'vitest';

import { bigWordOf } from './bigWords';
import type { FieldHighlight } from './types';

const highlight = (kind: FieldHighlight['kind'], extra: Partial<FieldHighlight> = {}) =>
  ({
    kind,
    label: kind.toUpperCase(),
    quarter: 1,
    offenseIsHome: true,
    teamIsHome: false,
    ...extra,
  }) satisfies FieldHighlight;

describe('bigWordOf', () => {
  it('spells the big moments in the color of the team that made them', () => {
    expect(bigWordOf(highlight('touchdown'))).toEqual({
      text: 'TOUCHDOWN',
      tone: 'team',
      team: 'away',
    });
    expect(bigWordOf(highlight('return_touchdown'))?.text).toBe('TOUCHDOWN');
    expect(bigWordOf(highlight('interception'))).toEqual({
      text: 'INTERCEPTED',
      tone: 'team',
      team: 'away',
    });
    expect(bigWordOf(highlight('safety'))).toEqual({
      text: 'SAFETY',
      tone: 'team',
      team: 'away',
      line: [{ team: 'away' }, ' +2'],
    });
  });

  it('spells a fumble in amber, the ball still loose', () => {
    expect(bigWordOf(highlight('fumble'))).toEqual({
      text: 'FUMBLE',
      tone: 'amber',
      team: null,
      line: ['BALL IS LOOSE'],
    });
  });

  it("spells a decisive kick IT'S GOOD for the kicker or a neutral NO GOOD, and no other kick", () => {
    const decisive = {};
    expect(bigWordOf(highlight('field_goal', { decisive, teamIsHome: true }))).toEqual({
      text: "IT'S GOOD",
      tone: 'team',
      team: 'home',
    });
    expect(bigWordOf(highlight('missed_field_goal', { decisive }))).toEqual({
      text: 'NO GOOD',
      tone: 'neutral',
      team: null,
    });
    expect(bigWordOf(highlight('field_goal'))).toBeNull();
  });

  it('spells a decisive kick that was blocked BLOCKED, not NO GOOD', () => {
    const blocked = {
      decisive: {},
      path: { segments: [{ kind: 'kick', from: 63, to: 70, team: 'offense', blocked: true }] },
    } satisfies Partial<FieldHighlight>;
    expect(bigWordOf(highlight('missed_field_goal', blocked))?.text).toBe('BLOCKED');
  });

  // A 4th down stopped at the goal line was drawn reaching the end zone with nothing on the field,
  // so it read as a touchdown
  it('spells a stopped 4th down TURNOVER ON DOWNS for the defense, with where it takes the ball', () => {
    const stopped = highlight('turnover_on_downs', {
      offenseIsHome: true,
      teamIsHome: true,
      path: { segments: [{ kind: 'ground', from: 97, to: 98, team: 'offense' }] },
    });

    expect(bigWordOf(stopped)).toEqual({
      text: 'TURNOVER ON DOWNS',
      tone: 'team',
      team: 'away',
      line: [{ team: 'away' }, ' · ', 'BALL AT ', { team: 'away' }, ' 2'],
    });
  });

  it("spells the quarter's end in neutral, and no word for the other highlights", () => {
    expect(bigWordOf(highlight('end_of_quarter', { label: 'HALFTIME' }))).toEqual({
      text: 'HALFTIME',
      tone: 'neutral',
      team: null,
    });
    expect(bigWordOf(highlight('big_play'))).toBeNull();
    expect(bigWordOf(highlight('sack'))).toBeNull();
  });
});
