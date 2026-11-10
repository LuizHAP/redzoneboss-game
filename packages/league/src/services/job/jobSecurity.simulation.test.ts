import { games } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import type { JobTrust } from '@endzone/shared/types/job';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { loadTeamStrength } from './loadTeamStrength';
import { dismissalReason } from '../../domains/job/dismissalRule/dismissalRule';
import { applyGame } from '../../domains/job/gameTrust/gameTrust';
import { DISMISSAL } from '../../domains/job/jobThresholds/jobThresholds';
import { expectedWinRate, goalForRank } from '../../domains/job/seasonGoal/seasonGoal';
import { DrizzlePlayerRepository } from '../../repositories/player/drizzlePlayerRepository';
import { accountForTest } from '../../testing/accountForTest';
import { BackgroundGameSimulationFacade } from '../backgroundGameSimulation/backgroundGameSimulationFacade';
import { PlayExecutionService } from '../backgroundGameSimulation/playExecutionService';
import { startCareer } from '../career/startCareer';
import { fastForwardWeek } from '../fastForward/fastForwardWeek/fastForwardWeek';
import type { FastForwardStep } from '../fastForward/types';

interface Season {
  dismissedWeeks: number[];
  trusts: JobTrust[];
}

let outcomes: Map<string, Season>;

// Every team is treated as if the player coached it through the same simulated season.
function coachSeason(
  teamId: string,
  rows: Array<typeof games.$inferSelect>,
  ranks: Map<string, number>
): { dismissedWeek: number | null; trusts: JobTrust[] } {
  const own = ranks.get(teamId) ?? 16;
  const goal = goalForRank(own);
  const lastWeek = Math.max(...rows.map((row) => row.week));
  let trust: JobTrust = { owner: 60, fans: 60, lockerRoom: 60 };
  let wins = 0;
  let streak = 0;
  const scores: number[] = [];
  const trusts: JobTrust[] = [];
  const mine = rows
    .filter((row) => row.homeTeamId === teamId || row.awayTeamId === teamId)
    .sort((a, b) => a.week - b.week);
  for (const [played, row] of mine.entries()) {
    const home = row.homeTeamId === teamId;
    const pointsFor = home ? row.homeScore : row.awayScore;
    const pointsAgainst = home ? row.awayScore : row.homeScore;
    const applied = applyGame(trust, {
      pointsFor,
      pointsAgainst,
      home,
      ownRank: own,
      opponentRank: ranks.get(home ? row.awayTeamId : row.homeTeamId) ?? 16,
      winsBefore: wins,
      gamesBefore: played,
      expectedWinRate: expectedWinRate(own),
      streakBefore: streak,
    });
    trust = applied.after;
    trusts.push(trust);
    scores.push(applied.score);
    streak = applied.streakAfter;
    wins += pointsFor > pointsAgainst ? 1 : pointsFor === pointsAgainst ? 0.5 : 0;
    const reason = dismissalReason({
      week: row.week,
      closesRegularSeason: row.week >= lastWeek,
      recentScores: scores.slice(-DISMISSAL.STREAK_GAMES),
      owner: trust.owner,
      goal,
    });
    if (reason !== null) return { dismissedWeek: row.week, trusts };
  }
  return { dismissedWeek: null, trusts };
}

beforeAll(async () => {
  const db: Database = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const career = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000e2'),
    'team-kc'
  );
  const facade = new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
  const steps: FastForwardStep[] = [];
  for (let n = 0; n < 30 && steps.at(-1)?.closed.kind !== 'offseason'; n++) {
    steps.push(await fastForwardWeek(db, career.id, facade));
  }
  const regular = (await db.select().from(games).where(eq(games.seasonId, career.seasonId))).filter(
    (game) => game.status === 'completed' && game.playoffRound === null
  );
  const ranks = await loadTeamStrength(db, career.seasonId);
  outcomes = new Map();
  for (const teamId of ranks.keys()) {
    const result = coachSeason(teamId, regular, ranks);
    outcomes.set(teamId, {
      dismissedWeeks: result.dismissedWeek === null ? [] : [result.dismissedWeek],
      trusts: result.trusts,
    });
  }
}, 600_000);

describe('the job rules over a simulated season of the 32 teams', () => {
  it('keeps every value of every game between 0 and 100', () => {
    for (const { trusts } of outcomes.values()) {
      for (const trust of trusts) {
        for (const value of [trust.owner, trust.fans, trust.lockerRoom]) {
          expect(value).toBeGreaterThanOrEqual(0);
          expect(value).toBeLessThanOrEqual(100);
        }
      }
    }
  });

  it('dismisses a share of the coaches, never in the first six weeks', () => {
    const dismissed = [...outcomes.values()].filter((o) => o.dismissedWeeks.length > 0);
    const rate = dismissed.length / outcomes.size;

    // The rules are tuned to 8-25% of the coaches; one simulated season is noisy, so the test only
    // guards against a rule that dismisses nobody or half the league.
    expect(rate).toBeGreaterThan(0.03);
    expect(rate).toBeLessThan(0.38);
    for (const { dismissedWeeks } of dismissed) {
      for (const week of dismissedWeeks) expect(week).toBeGreaterThan(DISMISSAL.GRACE_WEEKS);
    }
  });

  it('spreads the trust: the strongest records end above the weakest', () => {
    const finals = [...outcomes.values()].map((o) => o.trusts.at(-1)!.owner).sort((a, b) => a - b);

    expect(finals.at(-1)! - finals[0]!).toBeGreaterThan(15);
  });
});
