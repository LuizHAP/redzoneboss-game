import {
  careerDismissals,
  careerJobOffers,
  careerJobStandings,
} from '@endzone/database/schema/careerJob';
import { games } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, lte, or } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { loadJobStanding } from './loadJobStanding';
import { recordWeekJob } from './recordWeekJob';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';

const TEAM = 'team-gb';
let db: Database;
let seasonId: string;
let careerId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  const career = await careerSeasonForTest(db, TEAM);
  seasonId = career.seasonId;
  careerId = career.id;
});

async function playRegularSeason(wins: boolean) {
  const regular = and(eq(games.seasonId, seasonId), lte(games.week, 16));
  const home = and(regular, eq(games.homeTeamId, TEAM));
  const away = and(regular, eq(games.awayTeamId, TEAM));
  const [won, lost] = [
    { status: 'completed' as const, homeScore: 30, awayScore: 10 },
    { status: 'completed' as const, homeScore: 10, awayScore: 30 },
  ];
  await db
    .update(games)
    .set(wins ? won : lost)
    .where(home);
  await db
    .update(games)
    .set(wins ? lost : won)
    .where(away);
  await db
    .update(games)
    .set({ status: 'completed', homeScore: 17, awayScore: 14 })
    .where(and(regular, eq(games.status, 'scheduled')));
}

const standings = () =>
  db.select().from(careerJobStandings).where(eq(careerJobStandings.careerId, careerId));
const dismissals = () =>
  db.select().from(careerDismissals).where(eq(careerDismissals.careerId, careerId));

describe('recordWeekJob', () => {
  it('records a game of the career team once, and a repeat adds nothing', async () => {
    await playRegularSeason(true);

    const first = await recordWeekJob(db, seasonId, 1);
    const second = await recordWeekJob(db, seasonId, 1);

    expect(first.recorded).toBe(true);
    expect(second.recorded).toBe(false);
    const rows = await standings();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.owner).toBeGreaterThan(60);
    expect(rows[0]!.jobScore).toBeGreaterThan(60);
  });

  it('starts a career with no recorded game at the starting values, stable', async () => {
    const standing = await loadJobStanding(db, careerId, seasonId, TEAM, {
      wins: 0,
      losses: 0,
      ties: 0,
    });

    expect(standing).toMatchObject({ owner: 60, fans: 60, lockerRoom: 60, status: 'stable' });
  });

  it('keeps the three values between 0 and 100 through a whole losing season', async () => {
    await playRegularSeason(false);

    for (let week = 1; week <= 16; week += 1) await recordWeekJob(db, seasonId, week);

    for (const row of await standings()) {
      for (const value of [row.owner, row.fans, row.lockerRoom, row.jobScore]) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(100);
      }
    }
  });

  it('dismisses a coach who loses every game, never before week 7, and offers 3 to 5 other teams', async () => {
    await playRegularSeason(false);

    let dismissedAt: number | null = null;
    for (let week = 1; week <= 16 && dismissedAt === null; week += 1) {
      const result = await recordWeekJob(db, seasonId, week);
      if (result.dismissal !== null) dismissedAt = week;
    }

    expect(dismissedAt).not.toBeNull();
    expect(dismissedAt!).toBeGreaterThanOrEqual(7);
    const [dismissal] = await dismissals();
    expect(dismissal).toMatchObject({ teamId: TEAM, reason: 'losing_streak', resolvedAt: null });
    const offers = await db
      .select()
      .from(careerJobOffers)
      .where(eq(careerJobOffers.dismissalId, dismissal!.id));
    expect(offers.length).toBeGreaterThanOrEqual(3);
    expect(offers.length).toBeLessThanOrEqual(5);
    expect(new Set(offers.map((o) => o.teamId)).size).toBe(offers.length);
    expect(offers.map((o) => o.teamId)).not.toContain(TEAM);
  });

  it('records nothing more for a career that has an open dismissal', async () => {
    await playRegularSeason(false);
    for (let week = 1; week <= 16; week += 1) await recordWeekJob(db, seasonId, week);
    const before = (await standings()).length;

    await recordWeekJob(db, seasonId, 16);

    expect((await standings()).length).toBe(before);
    expect(await dismissals()).toHaveLength(1);
  });

  it('keeps a coach who wins every game through the end of the regular season', async () => {
    await playRegularSeason(true);

    for (let week = 1; week <= 17; week += 1) {
      expect((await recordWeekJob(db, seasonId, week)).dismissal).toBeNull();
    }

    expect(await dismissals()).toHaveLength(0);
    const rows = await standings();
    expect(rows.every((row) => row.jobScore >= 60)).toBe(true);
  });

  it('ignores the games of a team the player does not coach', async () => {
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 0, awayScore: 40 })
      .where(
        and(
          eq(games.seasonId, seasonId),
          lte(games.week, 3),
          or(eq(games.homeTeamId, 'team-chi'), eq(games.awayTeamId, 'team-chi'))
        )
      );

    await recordWeekJob(db, seasonId, 1);

    expect(await standings()).toHaveLength(0);
  });
});
