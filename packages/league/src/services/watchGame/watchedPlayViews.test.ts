import type { DecidedPlay } from '@endzone/database/schema/schema';
import { describe, expect, it } from 'vitest';

import { gameStateAfter, snapViews } from './watchedPlayViews';

const HOME = 'team-gb';
let ordinal = 0;

function decided(
  elapsedStart: number,
  play: Record<string, unknown>,
  score: [number, number],
  extra: Partial<DecidedPlay> = {}
): DecidedPlay {
  return {
    gameId: 'g1',
    ordinal: ordinal++,
    elapsedStart,
    row: {
      quarter: 1,
      time: '12:00',
      down: 1,
      distance: 10,
      yardLine: 75,
      result: 'gain',
      yardsGained: 0,
      description: 'A play',
      teamId: HOME,
      isScoring: false,
      ...play,
    },
    homeScore: score[0],
    awayScore: score[1],
    quarter: 1,
    timeRemaining: 700,
    isFinal: false,
    highlight: null,
    lastScoringTeam: null,
    revealed: false,
    injuries: null,
    ...extra,
  };
}

describe('the plays of a watched game, as the live broadcast reads them', () => {
  it('makes a snap and its follow-ups one play: the touchdown, then the try and the kickoff', () => {
    ordinal = 0;
    const rows = [
      decided(100, { playType: 'run', yardsGained: 4, yardLine: 30 }, [0, 0]),
      // Every row of a snap carries the score the whole snap left, the try included.
      decided(
        140,
        { playType: 'pass', yardsGained: 25, result: 'touchdown', isScoring: true, yardLine: 75 },
        [7, 0],
        {
          highlight: {
            kind: 'touchdown',
            label: 'TOUCHDOWN',
            team: 'home',
            quarter: 1,
            time: '12:00',
          },
        }
      ),
      decided(
        140,
        { playType: 'extra_point', result: 'extra_point_good', isScoring: true },
        [7, 0]
      ),
      decided(140, { playType: 'kickoff', result: 'touchback' }, [7, 0]),
      decided(150, { playType: 'run', teamId: 'team-chi', down: 1, yardLine: 25 }, [7, 0]),
    ];

    const { play, followUps } = snapViews(rows, 1, 4, HOME);

    expect(play).toMatchObject({
      playType: 'pass',
      offense: 'home',
      points: 6,
      scoringTeam: 'home',
      highlight: { kind: 'touchdown' },
      yardsGained: 25,
    });
    expect(play.path).not.toBeNull();
    expect(
      followUps.map((followUp) => [followUp.playType, followUp.points, followUp.team])
    ).toEqual([
      ['extra_point', 1, 'home'],
      ['kickoff', 0, 'home'],
    ]);
    expect(followUps.every((followUp) => followUp.sketch === null)).toBe(true);
  });

  it('draws the try of a watched game as the live broadcast does: good, blocked, or not at all', () => {
    ordinal = 0;
    const tryAfterTouchdown = (result: string, isScoring: boolean) => [
      decided(140, { playType: 'pass', result: 'touchdown', isScoring: true }, [6, 0]),
      decided(140, { playType: 'extra_point', result, isScoring }, [isScoring ? 7 : 6, 0]),
      decided(140, { playType: 'kickoff', result: 'touchback' }, [isScoring ? 7 : 6, 0]),
    ];
    const pathOfTry = (result: string, isScoring: boolean) =>
      snapViews(tryAfterTouchdown(result, isScoring), 0, 2, HOME).followUps[0]!.path;

    expect(pathOfTry('extra_point_good', true)).toEqual({
      segments: [{ kind: 'kick', from: 78, to: 110, team: 'offense' }],
    });
    expect(pathOfTry('extra_point_blocked', false)).toEqual({
      segments: [{ kind: 'kick', from: 78, to: 85, team: 'offense', blocked: true }],
    });
    expect(pathOfTry('extra_point_missed', false)).toBeNull();
  });

  it('gives a safety its 2 points for the defense, as the engine marks it', () => {
    ordinal = 0;
    const rows = [
      decided(
        200,
        {
          playType: 'pass',
          result: 'sack',
          isScoring: true,
          description: 'Love sacked, SAFETY!',
          yardLine: 2,
        },
        [0, 2]
      ),
      decided(200, { playType: 'kickoff', result: 'touchback' }, [0, 2]),
    ];

    expect(snapViews(rows, 0, 2, HOME).play).toMatchObject({ points: 2, scoringTeam: 'away' });
  });

  it('calls a failed 4th down a turnover, as the live broadcast does', () => {
    ordinal = 0;
    const rows = [
      decided(300, { playType: 'run', down: 4, distance: 2, yardsGained: 1 }, [0, 0]),
      decided(340, { playType: 'pass', teamId: 'team-chi', down: 1 }, [0, 0]),
    ];

    expect(snapViews(rows, 0, 1, HOME).play).toMatchObject({
      isTurnover: true,
      isFirstDown: false,
    });
  });

  it('reads neither a first down nor a turnover from the kickoff that opens the second half', () => {
    ordinal = 0;
    const halftimeKickoff = (teamId: string) =>
      decided(
        1800,
        { playType: 'kickoff', result: 'touchback', teamId, down: 1, yardLine: 25, quarter: 3 },
        [0, 0],
        { quarter: 3 }
      );
    const lastSnap = decided(
      1790,
      { playType: 'run', down: 4, distance: 3, yardsGained: 1, quarter: 2 },
      [0, 0],
      { quarter: 2 }
    );

    expect(snapViews([lastSnap, halftimeKickoff(HOME)], 0, 1, HOME).play).toMatchObject({
      isFirstDown: false,
      isTurnover: false,
    });
    expect(snapViews([lastSnap, halftimeKickoff('team-chi')], 0, 1, HOME).play).toMatchObject({
      isFirstDown: false,
      isTurnover: false,
    });
  });

  it("reads the game's situation after the plays shown and the next snap before it", () => {
    ordinal = 0;
    const rows = [
      decided(100, { playType: 'field_goal', result: 'field_goal', isScoring: true }, [3, 0], {
        quarter: 1,
      }),
      decided(
        900,
        { playType: 'run', teamId: 'team-chi', down: 2, distance: 7, yardLine: 40, quarter: 2 },
        [3, 7],
        { quarter: 2, timeRemaining: 480 }
      ),
      decided(
        960,
        { playType: 'pass', teamId: 'team-chi', down: 3, distance: 2, yardLine: 48, quarter: 2 },
        [3, 7],
        { quarter: 2 }
      ),
    ];

    const { gameState, nextDown } = gameStateAfter(rows, 2, HOME);

    expect(gameState).toMatchObject({
      homeScore: 3,
      awayScore: 7,
      quarter: 2,
      timeRemaining: '8:00',
      isCompleted: false,
      homeByQuarter: [3, 0, 0, 0],
      awayByQuarter: [0, 7, 0, 0],
    });
    expect(nextDown).toEqual({
      down: 3,
      distance: 2,
      yardLine: 48,
      possession: 'away',
      fieldPosition: 'Own 48',
    });
  });

  it('says the game is over after its final play', () => {
    ordinal = 0;
    const rows = [
      decided(3590, { playType: 'kneel' }, [24, 17], {
        isFinal: true,
        quarter: 4,
        timeRemaining: 0,
      }),
    ];

    expect(gameStateAfter(rows, 1, HOME).gameState).toMatchObject({
      isCompleted: true,
      timeRemaining: '0:00',
    });
  });
});
