import type { PlayOutcome } from '@endzone/shared/types/simulation';
import { describe, expect, it } from 'vitest';

import { followUpHighlight, highlightTeam, rememberHighlight, summarizePlay } from '../playSummary';
import type { BackgroundGameWorker, PlayResult } from '../types';

const worker = (state: Partial<BackgroundGameWorker> = {}) =>
  ({
    homeTeamId: 'HOME',
    awayTeamId: 'AWAY',
    possession: 'home',
    homeScore: 0,
    awayScore: 0,
    quarter: 2,
    timeRemaining: 600,
    down: 1,
    distance: 10,
    yardLine: 40,
    ...state,
  }) as BackgroundGameWorker;

const shared = (overrides: Partial<PlayOutcome>): PlayOutcome => ({
  playType: 'pass',
  result: 'complete',
  yardsGained: 8,
  isFirstDown: false,
  isTurnover: false,
  isScoring: false,
  description: '',
  timeElapsed: 30,
  offenseTeamId: 'HOME',
  ...overrides,
});

const play = (result: string, yards: number, outcome?: Partial<PlayOutcome>): PlayResult => ({
  result,
  yards,
  points: 0,
  description: '',
  timeElapsed: 30,
  ...(outcome ? { sharedOutcome: shared({ yardsGained: yards, ...outcome }) } : {}),
});

describe('summarizePlay', () => {
  it('credits a touchdown and a field goal to the offense', () => {
    const touchdown = summarizePlay(
      worker(),
      'pass',
      play('touchdown', 60, { result: 'touchdown', isScoring: true, scoringType: 'touchdown' })
    );
    expect(touchdown).toMatchObject({ scoringTeam: 'home', points: 6 });
    expect(touchdown.highlight?.label).toBe('60-YARD TOUCHDOWN');

    const fieldGoal = summarizePlay(
      worker({ yardLine: 65, down: 4 }),
      'field_goal',
      play('field_goal', 0)
    );
    expect(fieldGoal).toMatchObject({ scoringTeam: 'home', points: 3, isTurnover: false });
    expect(fieldGoal.highlight?.label).toBe('52-YARD FIELD GOAL');
  });

  // A pick-six was saved and shown under the offense that threw it.
  it('credits a takeaway run back for a score to the defense', () => {
    const pickSix = summarizePlay(
      worker(),
      'pass',
      play('interception', 0, {
        result: 'interception',
        isTurnover: true,
        isScoring: true,
        scoringType: 'touchdown',
        scoringTeamId: 'AWAY',
      })
    );
    expect(pickSix).toMatchObject({ scoringTeam: 'away', points: 6, isTurnover: true });
    expect(pickSix.highlight?.label).toBe('PICK SIX');

    const puntReturn = summarizePlay(worker({ down: 4 }), 'punt', play('return_touchdown', -40));
    expect(puntReturn).toMatchObject({ scoringTeam: 'away', points: 6 });
    expect(puntReturn.highlight?.label).toBe('PUNT RETURN TD');
  });

  // A catch knocked loose past the sticks showed a first down next to the turnover.
  it('gives no first down on a lost fumble, and tells a strip-sack from a catch fumbled', () => {
    const catchFumble = summarizePlay(
      worker(),
      'pass',
      play('fumble', 14, { result: 'fumble_lost', isTurnover: true, secondaryPlayerId: 'WR' })
    );
    expect(catchFumble).toMatchObject({ isFirstDown: false, isTurnover: true });
    expect(catchFumble.highlight?.label).toBe('FUMBLE');

    const stripSack = summarizePlay(
      worker({ down: 3 }),
      'pass',
      play('fumble', -7, { result: 'fumble_lost', isTurnover: true })
    );
    expect(stripSack).toMatchObject({ isSack: true, isTurnover: true });
    expect(stripSack.highlight?.label).toBe('STRIP SACK');
    expect(catchFumble.isSack).toBe(false);
  });

  it('turns a failed 4th down over and scores a safety for the defense', () => {
    const downs = summarizePlay(
      worker({ down: 4, distance: 2 }),
      'run',
      play('rush', 1, { playType: 'run', result: 'rush' })
    );
    expect(downs).toMatchObject({ isTurnover: true, isFirstDown: false });
    expect(downs.highlight?.kind).toBe('turnover_on_downs');

    // The worker credited a safety no points, so the score rose by 2 with no play to show it.
    const safety = summarizePlay(
      worker({ yardLine: 2 }),
      'run',
      play('rush', -3, { playType: 'run', result: 'rush' })
    );
    expect(safety).toMatchObject({ scoringTeam: 'away', points: 2 });
    expect(safety.highlight?.kind).toBe('safety');
  });

  it('leaves a play wiped out by a penalty without a highlight', () => {
    const flagged = summarizePlay(worker(), 'pass', play('penalty', 45, { result: 'penalty' }));
    expect(flagged.highlight).toBeNull();
  });
});

// The week's scoreboard showed only the score of the other games, and the scoring team after a
// pick-six was the offense that threw it.
describe('the highlight a game keeps for the week scoreboard', () => {
  it('keeps the latest one, for the team that made it', () => {
    const game = worker({ down: 3 });
    const sack = summarizePlay(
      game,
      'pass',
      play('fumble', -7, { result: 'fumble_lost', isTurnover: true })
    );
    rememberHighlight(game, sack.highlight, highlightTeam(game, sack), '4:12');
    expect(game.lastHighlight).toEqual({
      kind: 'fumble',
      label: 'STRIP SACK',
      team: 'away',
      quarter: 2,
      time: '4:12',
    });

    rememberHighlight(game, null, 'home', '3:40');
    expect(game.lastHighlight?.label).toBe('STRIP SACK');
    rememberHighlight(game, followUpHighlight(game, 'two_point', true), 'home', '3:40');
    expect(game.lastHighlight).toMatchObject({ label: '2-PT CONVERSION', team: 'home' });
  });
});
