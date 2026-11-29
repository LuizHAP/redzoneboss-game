import type { JobTrust } from '@endzone/shared/types/job';
import { describe, expect, it } from 'vitest';

import { replayTeamSeason } from './replayTeamSeason';
import type { RegularResult } from './types';
import { applyGame } from '../gameTrust/gameTrust';
import { JOB_START } from '../jobThresholds/jobThresholds';
import { expectedWinRate, goalForRank } from '../seasonGoal/seasonGoal';

const TEAM = 'team-a';

function season(scores: number[][]): RegularResult[] {
  return scores.map(([own, other], index) => ({
    week: index + 1,
    homeTeamId: index % 2 === 0 ? TEAM : `opp-${index}`,
    awayTeamId: index % 2 === 0 ? `opp-${index}` : TEAM,
    homeScore: index % 2 === 0 ? own! : other!,
    awayScore: index % 2 === 0 ? other! : own!,
  }));
}

const ranks = new Map([[TEAM, 10]]);

describe('replayTeamSeason', () => {
  it('ends a team that wins every game above 60 on every meter', () => {
    const replay = replayTeamSeason(TEAM, season(Array(17).fill([31, 10])), ranks);

    expect(replay.trust.owner).toBeGreaterThan(60);
    expect(replay.trust.fans).toBeGreaterThan(60);
    expect(replay.trust.lockerRoom).toBeGreaterThan(60);
    expect(replay.record).toEqual({ wins: 17, losses: 0, ties: 0 });
  });

  it('ends a team that loses every game under 30 in score', () => {
    const replay = replayTeamSeason(TEAM, season(Array(17).fill([3, 27])), ranks);

    expect(replay.score).toBeLessThan(30);
    expect(replay.record).toEqual({ wins: 0, losses: 17, ties: 0 });
  });

  it('equals folding the same games through applyGame from the new-career start', () => {
    const results = season([
      [24, 17],
      [10, 20],
      [21, 21],
    ]);
    const own = ranks.get(TEAM)!;
    let trust: JobTrust = {
      owner: JOB_START.NEW_CAREER,
      fans: JOB_START.NEW_CAREER,
      lockerRoom: JOB_START.NEW_CAREER,
    };
    let wins = 0;
    let streak = 0;
    for (const [played, [pointsFor, pointsAgainst]] of [
      [24, 17],
      [10, 20],
      [21, 21],
    ].entries()) {
      const home = played % 2 === 0;
      const applied = applyGame(trust, {
        pointsFor: pointsFor!,
        pointsAgainst: pointsAgainst!,
        home,
        ownRank: own,
        opponentRank: 16,
        winsBefore: wins,
        gamesBefore: played,
        expectedWinRate: expectedWinRate(own),
        streakBefore: streak,
      });
      trust = applied.after;
      streak = applied.streakAfter;
      wins += pointsFor! > pointsAgainst! ? 1 : pointsFor === pointsAgainst ? 0.5 : 0;
    }

    const replay = replayTeamSeason(TEAM, results, ranks);

    expect(replay.trust).toEqual(trust);
    expect(replay.record).toEqual({ wins: 1, losses: 1, ties: 1 });
    expect(replay.goal).toBe(goalForRank(own));
  });

  it('counts the games the team played and no other', () => {
    const results = [
      ...season([[10, 3]]),
      { week: 2, homeTeamId: 'x', awayTeamId: 'y', homeScore: 50, awayScore: 0 },
    ];

    expect(replayTeamSeason(TEAM, results, ranks).record).toEqual({
      wins: 1,
      losses: 0,
      ties: 0,
    });
  });
});
