import type { Play } from '@endzone/database/schema/schema';
import { describe, expect, it } from 'vitest';

import { driveStatsFromPlays } from './driveStatsFromPlays';

const HOME = 'team-gb';
const AWAY = 'team-ind';

let sequence = 0;

function play(fields: Partial<Play> & Pick<Play, 'teamId' | 'playType' | 'result'>): Play {
  sequence++;
  return {
    id: `play-${sequence}`,
    sequence,
    gameId: 'game-1',
    quarter: 1,
    time: '15:00',
    down: 1,
    distance: 10,
    yardLine: 25,
    yardsGained: 0,
    playerId: null,
    secondaryPlayerId: null,
    defensivePlayerId: null,
    description: '',
    isScoring: false,
    createdAt: '2026-10-15T00:00:00Z',
    ...fields,
  };
}

const stats = (plays: Play[]) => driveStatsFromPlays(plays, HOME, AWAY);

describe('driveStatsFromPlays', () => {
  it('counts a first down for a run or pass that gains the distance, and none for a fumble', () => {
    const { home } = stats([
      play({ teamId: HOME, playType: 'run', result: 'rush', distance: 10, yardsGained: 12 }),
      play({ teamId: HOME, playType: 'screen', result: 'complete', distance: 4, yardsGained: 4 }),
      play({ teamId: HOME, playType: 'pass', result: 'fumble', distance: 6, yardsGained: 9 }),
      play({ teamId: HOME, playType: 'pass', result: 'penalty', distance: 6, yardsGained: 15 }),
    ]);

    expect(home.firstDowns).toBe(2);
  });

  it('counts third downs on runs and passes, converted when they gain the distance', () => {
    const { away } = stats([
      play({
        teamId: AWAY,
        playType: 'pass',
        result: 'complete',
        down: 3,
        distance: 7,
        yardsGained: 8,
      }),
      play({ teamId: AWAY, playType: 'run', result: 'rush', down: 3, distance: 2, yardsGained: 1 }),
      play({ teamId: AWAY, playType: 'punt', result: 'punt', down: 4, distance: 1 }),
      play({
        teamId: AWAY,
        playType: 'run',
        result: 'penalty',
        down: 3,
        distance: 5,
        yardsGained: -5,
      }),
    ]);

    expect(away).toMatchObject({ thirdDownAttempts: 2, thirdDownConversions: 1 });
  });

  it('gives a possession to the team receiving a kickoff or a punt', () => {
    const result = stats([
      play({ teamId: AWAY, playType: 'kickoff', result: 'touchback' }),
      play({ teamId: HOME, playType: 'run', result: 'rush', yardsGained: 3 }),
      play({ teamId: HOME, playType: 'punt', result: 'punt', down: 4 }),
      play({
        teamId: AWAY,
        playType: 'punt',
        result: 'return_touchdown',
        down: 4,
        isScoring: true,
      }),
    ]);

    expect(result.home.possessions).toBe(2);
    expect(result.away.possessions).toBe(1);
  });

  it('gives a possession to the defense on a takeaway, a missed field goal and a turnover on downs', () => {
    const { away } = stats([
      play({ teamId: HOME, playType: 'pass', result: 'interception' }),
      play({ teamId: HOME, playType: 'run', result: 'fumble', yardsGained: 4 }),
      play({ teamId: HOME, playType: 'field_goal', result: 'missed', down: 4 }),
      play({ teamId: HOME, playType: 'run', result: 'rush', down: 4, distance: 2, yardsGained: 1 }),
    ]);

    expect(away.possessions).toBe(4);
  });

  it('gives no possession on a made field goal, a converted 4th down, a try or a takeaway returned for a score', () => {
    const { home, away } = stats([
      play({
        teamId: HOME,
        playType: 'field_goal',
        result: 'field_goal',
        down: 4,
        isScoring: true,
      }),
      play({ teamId: HOME, playType: 'run', result: 'rush', down: 4, distance: 1, yardsGained: 2 }),
      play({ teamId: HOME, playType: 'pass', result: 'interception', isScoring: true }),
      play({ teamId: AWAY, playType: 'extra_point', result: 'extra_point_good' }),
    ]);

    expect(home.possessions).toBe(0);
    expect(away.possessions).toBe(0);
  });

  it('gives each snap the clock that ran until the next row, kicks and tries left out', () => {
    const { home, away } = stats([
      play({ teamId: AWAY, playType: 'kickoff', result: 'kickoff', time: '15:00' }),
      play({ teamId: HOME, playType: 'run', result: 'rush', time: '14:54' }),
      play({ teamId: HOME, playType: 'pass', result: 'touchdown', time: '14:20', isScoring: true }),
      play({ teamId: HOME, playType: 'extra_point', result: 'extra_point_good', time: '14:12' }),
      play({ teamId: HOME, playType: 'kickoff', result: 'touchback', time: '14:12' }),
      play({ teamId: AWAY, playType: 'run', result: 'rush', time: '14:12' }),
      play({ teamId: AWAY, playType: 'run', result: 'penalty', time: '13:40' }),
      play({ teamId: AWAY, playType: 'pass', result: 'incomplete', time: '13:40' }),
      play({ teamId: AWAY, playType: 'punt', result: 'punt', time: '13:35', down: 4 }),
      play({ teamId: HOME, playType: 'run', result: 'rush', time: '13:20' }),
    ]);

    expect(home.timeOfPossessionSeconds).toBe(34 + 8 + 13 * 60 + 20);
    expect(away.timeOfPossessionSeconds).toBe(32 + 5 + 15);
  });

  // The game's own count added a play's whole runoff when the clock stopped at the two-minute
  // warning or at 0:00; the box score keeps the clock that ran.
  it('stops at the two-minute warning and at the end of a quarter', () => {
    const { home } = stats([
      play({ teamId: HOME, playType: 'run', result: 'rush', quarter: 2, time: '2:32' }),
      play({ teamId: HOME, playType: 'pass', result: 'incomplete', quarter: 2, time: '2:00' }),
      play({ teamId: HOME, playType: 'run', result: 'rush', quarter: 2, time: '1:55' }),
      play({ teamId: HOME, playType: 'pass', result: 'complete', quarter: 2, time: '0:05' }),
      play({ teamId: AWAY, playType: 'kickoff', result: 'touchback', quarter: 3, time: '15:00' }),
    ]);

    expect(home.timeOfPossessionSeconds).toBe(152);
  });

  it("counts no clock for the game's last snap in overtime, whose runoff isn't saved", () => {
    const { home } = stats([
      play({ teamId: HOME, playType: 'run', result: 'rush', quarter: 5, time: '6:00' }),
      play({
        teamId: HOME,
        playType: 'pass',
        result: 'touchdown',
        quarter: 5,
        time: '5:25',
        isScoring: true,
      }),
    ]);

    expect(home.timeOfPossessionSeconds).toBe(35);
  });

  it('reads the plays in the order they were saved', () => {
    const first = play({ teamId: HOME, playType: 'run', result: 'rush', time: '15:00' });
    const second = play({ teamId: AWAY, playType: 'run', result: 'rush', time: '14:30' });

    const { home, away } = stats([second, first]);

    expect(home.timeOfPossessionSeconds).toBe(30);
    expect(away.timeOfPossessionSeconds).toBe(14 * 60 + 30);
  });
});
