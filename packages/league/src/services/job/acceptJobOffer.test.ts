import {
  careerDismissals,
  careerJobOffers,
  careerJobStandings,
  careerSeasonGoals,
} from '@endzone/database/schema/careerJob';
import { careers } from '@endzone/database/schema/careers';
import { games } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, lte, or } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { acceptJobOffer } from './acceptJobOffer';
import { loadDismissal } from './loadDismissal';
import { loadJobStanding } from './loadJobStanding';
import { recordWeekJob } from './recordWeekJob';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { readActiveCareer } from '../career/readActiveCareer';

const TEAM = 'team-gb';
let db: Database;
let seasonId: string;
let careerId: string;
let userId: string;

async function loseEverything() {
  const regular = and(eq(games.seasonId, seasonId), lte(games.week, 16));
  await db
    .update(games)
    .set({ status: 'completed', homeScore: 10, awayScore: 30 })
    .where(and(regular, eq(games.homeTeamId, TEAM)));
  await db
    .update(games)
    .set({ status: 'completed', homeScore: 30, awayScore: 10 })
    .where(and(regular, eq(games.awayTeamId, TEAM)));
  await db
    .update(games)
    .set({ status: 'completed', homeScore: 20, awayScore: 17 })
    .where(and(regular, eq(games.status, 'scheduled')));
}

async function dismiss() {
  await loseEverything();
  for (let week = 1; week <= 16; week += 1) {
    if ((await recordWeekJob(db, seasonId, week)).dismissal !== null) return;
  }
  throw new Error('the coach was never dismissed');
}

beforeEach(async () => {
  db = await createTestDatabase();
  const career = await careerSeasonForTest(db, TEAM);
  seasonId = career.seasonId;
  careerId = career.id;
  const [row] = await db.select().from(careers).where(eq(careers.id, careerId));
  userId = row!.userId!;
});

describe('a dismissed career', () => {
  it('is read as dismissed until an offer is taken, and not before the dismissal', async () => {
    expect((await readActiveCareer(db, userId))?.dismissed).toBeUndefined();

    await dismiss();

    expect((await readActiveCareer(db, userId))?.dismissed).toBe(true);
  });

  it('shows the dismissal with its offers', async () => {
    await dismiss();

    const view = await loadDismissal(db, careerId);

    expect(view?.team.id).toBe(TEAM);
    expect(view?.reason).toBe('losing_streak');
    expect(view!.offers.length).toBeGreaterThanOrEqual(3);
    expect(view!.offers.every((offer) => offer.team.id !== TEAM)).toBe(true);
    expect(view?.score).toBeLessThan(25);
  });

  it('moves to the offered team, restarts the trust at 50 and plays on', async () => {
    await dismiss();
    const [offer] = (await loadDismissal(db, careerId))!.offers;

    const moved = await acceptJobOffer(db, careerId, offer!.id);

    expect(moved.teamId).toBe(offer!.team.id);
    const [career] = await db.select().from(careers).where(eq(careers.id, careerId));
    expect(career?.teamId).toBe(offer!.team.id);
    expect((await readActiveCareer(db, userId))?.dismissed).toBeUndefined();
    const standing = await loadJobStanding(db, careerId, seasonId, offer!.team.id, {
      wins: 0,
      losses: 0,
      ties: 0,
    });
    expect(standing).toMatchObject({ owner: 50, fans: 50, lockerRoom: 50 });
    const [goal] = await db
      .select()
      .from(careerSeasonGoals)
      .where(
        and(eq(careerSeasonGoals.careerId, careerId), eq(careerSeasonGoals.teamId, offer!.team.id))
      );
    expect(goal?.startTrust).toBe(50);
    expect(await loadDismissal(db, careerId)).toBeNull();
  });

  it("records the new team's next game, not the old team's", async () => {
    await dismiss();
    const [offer] = (await loadDismissal(db, careerId))!.offers;
    await acceptJobOffer(db, careerId, offer!.id);
    const [last] = await db
      .select({ week: careerDismissals.week })
      .from(careerDismissals)
      .where(eq(careerDismissals.careerId, careerId));
    const next = last!.week + 1;
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 31, awayScore: 10 })
      .where(
        and(
          eq(games.seasonId, seasonId),
          eq(games.week, next),
          eq(games.homeTeamId, offer!.team.id)
        )
      );
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 10, awayScore: 31 })
      .where(
        and(
          eq(games.seasonId, seasonId),
          eq(games.week, next),
          eq(games.awayTeamId, offer!.team.id)
        )
      );

    await recordWeekJob(db, seasonId, next);

    const rows = await db
      .select()
      .from(careerJobStandings)
      .where(and(eq(careerJobStandings.careerId, careerId), eq(careerJobStandings.week, next)));
    expect(rows.map((row) => row.teamId)).toEqual([offer!.team.id]);
    expect(rows[0]!.owner).toBeGreaterThanOrEqual(50);
  });

  it('refuses an offer twice, an unknown one and one of another career', async () => {
    await dismiss();
    const [offer] = (await loadDismissal(db, careerId))!.offers;
    await acceptJobOffer(db, careerId, offer!.id);

    await expect(acceptJobOffer(db, careerId, offer!.id)).rejects.toMatchObject({
      statusCode: 409,
    });
    await expect(acceptJobOffer(db, careerId, 'no-such-offer')).rejects.toMatchObject({
      statusCode: 409,
    });
    const [row] = await db.select().from(careerJobOffers).where(eq(careerJobOffers.id, offer!.id));
    expect(row?.acceptedAt).not.toBeNull();
    await expect(acceptJobOffer(db, 'another-career', offer!.id)).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  it('is dismissed again by the rules of the new team when it keeps losing', async () => {
    await dismiss();
    const first = (await loadDismissal(db, careerId))!;
    const offer = first.offers[0]!;
    await acceptJobOffer(db, careerId, offer.id);
    const team = offer.team.id;
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 3, awayScore: 40 })
      .where(and(eq(games.seasonId, seasonId), eq(games.homeTeamId, team)));
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 40, awayScore: 3 })
      .where(and(eq(games.seasonId, seasonId), eq(games.awayTeamId, team)));
    await db
      .update(games)
      .set({ status: 'completed' })
      .where(
        and(
          eq(games.seasonId, seasonId),
          or(eq(games.homeTeamId, team), eq(games.awayTeamId, team))
        )
      );

    let again = false;
    for (let week = first.week + 1; week <= 17 && !again; week += 1) {
      again = (await recordWeekJob(db, seasonId, week)).dismissal !== null;
    }

    expect(again).toBe(true);
    expect(
      (await db.select().from(careerDismissals).where(eq(careerDismissals.careerId, careerId)))
        .length
    ).toBe(2);
  });
});
