import { describe, expect, it } from 'vitest';

import { highlightOf, type HighlightCandidate } from './playHighlight';

const play = (overrides: Partial<HighlightCandidate> = {}): HighlightCandidate => ({
  playType: 'run',
  yardsGained: 4,
  down: 1,
  distance: 10,
  quarter: 2,
  secondsLeft: 600,
  offenseLead: 0,
  touchdown: null,
  safety: false,
  turnover: null,
  sack: false,
  firstDown: false,
  fieldGoal: null,
  twoPointGood: false,
  ...overrides,
});

describe('highlightOf', () => {
  it('leaves a routine play out', () => {
    expect(highlightOf(play())).toBeNull();
    expect(highlightOf(play({ yardsGained: 12, firstDown: true }))).toBeNull();
    expect(highlightOf(play({ sack: true, yardsGained: -6, down: 2 }))).toBeNull();
  });

  it('replays every score, a long touchdown with its yards', () => {
    expect(highlightOf(play({ touchdown: 'offense', yardsGained: 3 }))?.label).toBe('TOUCHDOWN');
    expect(highlightOf(play({ touchdown: 'offense', yardsGained: 45 }))?.label).toBe(
      '45-YARD TOUCHDOWN'
    );
    expect(highlightOf(play({ safety: true }))?.kind).toBe('safety');
    expect(highlightOf(play({ playType: 'two_point', twoPointGood: true }))?.kind).toBe(
      'two_point'
    );
    expect(
      highlightOf(play({ playType: 'field_goal', fieldGoal: { made: true, distance: 52 } }))?.label
    ).toBe('52-YARD FIELD GOAL');
  });

  it('names a return touchdown by what was returned', () => {
    const defenseScores = { touchdown: 'defense' as const };
    expect(highlightOf(play({ ...defenseScores, turnover: 'interception' }))?.label).toBe(
      'PICK SIX'
    );
    expect(highlightOf(play({ ...defenseScores, turnover: 'strip_sack' }))?.label).toBe(
      'FUMBLE RETURN TD'
    );
    expect(highlightOf(play({ ...defenseScores, playType: 'punt' }))?.label).toBe('PUNT RETURN TD');
    expect(highlightOf(play({ ...defenseScores, playType: 'kickoff' }))?.label).toBe(
      'KICK RETURN TD'
    );
  });

  it('replays every takeaway', () => {
    expect(highlightOf(play({ turnover: 'interception' }))?.label).toBe('INTERCEPTION');
    expect(highlightOf(play({ turnover: 'fumble', yardsGained: 25 }))?.label).toBe('FUMBLE');
    expect(highlightOf(play({ turnover: 'strip_sack', sack: true }))?.label).toBe('STRIP SACK');
    expect(highlightOf(play({ turnover: 'downs', down: 4 }))?.kind).toBe('turnover_on_downs');
  });

  it('replays gains of 20 yards or more, but not a long punt', () => {
    expect(highlightOf(play({ yardsGained: 20, firstDown: true }))?.label).toBe('+20 YARDS');
    expect(highlightOf(play({ yardsGained: 19 }))).toBeNull();
    expect(highlightOf(play({ playType: 'punt', yardsGained: 55 }))).toBeNull();
  });

  it('replays the plays that swing a game: misses, 4th downs, late first downs, passing-down sacks', () => {
    expect(
      highlightOf(play({ playType: 'field_goal', fieldGoal: { made: false, distance: 48 } }))?.label
    ).toBe('MISSED 48-YARD FG');
    expect(highlightOf(play({ down: 4, distance: 1, firstDown: true }))?.kind).toBe('fourth_down');
    const late = { quarter: 4, secondsLeft: 90, firstDown: true };
    expect(highlightOf(play({ ...late, offenseLead: -4 }))?.kind).toBe('clutch');
    expect(highlightOf(play({ ...late, offenseLead: -14 }))).toBeNull();
    expect(highlightOf(play({ ...late, offenseLead: 3 }))).toBeNull();
    expect(highlightOf(play({ sack: true, yardsGained: -7, down: 3 }))?.label).toBe(
      'SACK ON 3RD DOWN'
    );
  });
});
