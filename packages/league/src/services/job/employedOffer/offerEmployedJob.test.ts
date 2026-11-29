import { careerEmployedOffers } from '@endzone/database/schema/careerEmployedOffers';
import { careerDismissals, careerJobStandings } from '@endzone/database/schema/careerJob';
import type { CoachFiring } from '@endzone/database/schema/coachFirings';
import { games } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { offerEmployedJob } from './offerEmployedJob';
import { EMPLOYED_OFFER } from '../../../domains/job/jobThresholds/jobThresholds';
import { goalForRank } from '../../../domains/job/seasonGoal/seasonGoal';
import { careerSeasonForTest } from '../../../testing/careerSeasonForTest';

vi.mock('uuid', async () => ({
  ...(await vi.importActual<typeof import('uuid')>('uuid')),
  v4: () => 'fixed-offer-id',
}));

const OWN = 'team-gb';
let db: Database;
let careerId: string;
let seasonId: string;

const ranks = new Map([
  [OWN, 12],
  ['team-kc', 3],
  ['team-buf', 20],
]);

const firing = (teamId: string): CoachFiring => ({
  id: `f-${teamId}`,
  seasonId,
  teamId,
  week: 17,
  reason: 'job_score',
  wins: 3,
  losses: 14,
  ties: 0,
  goal: goalForRank(ranks.get(teamId)!),
  owner: 20,
  fans: 20,
  lockerRoom: 20,
  jobScore: 20,
  createdAt: '',
});

async function standAt(score: number) {
  const [game] = await db.select().from(games).where(eq(games.seasonId, seasonId)).limit(1);
  await db.insert(careerJobStandings).values({
    id: `stand-${score}`,
    careerId,
    seasonId,
    teamId: OWN,
    gameId: game!.id,
    week: 16,
    owner: score,
    fans: score,
    lockerRoom: score,
    ownerDelta: 0,
    fansDelta: 0,
    lockerRoomDelta: 0,
    jobScore: score,
    factors: [],
    createdAt: new Date().toISOString(),
  });
}

const offers = () =>
  db.select().from(careerEmployedOffers).where(eq(careerEmployedOffers.careerId, careerId));
const offer = (firings = [firing('team-kc'), firing('team-buf')]) =>
  offerEmployedJob(db, { careerId, seasonId, firings, ranks });

beforeEach(async () => {
  db = await createTestDatabase();
  const career = await careerSeasonForTest(db, OWN);
  careerId = career.id;
  seasonId = career.seasonId;
});

describe('offerEmployedJob', () => {
  it('stores one waiting offer with the offering team facts and the career own rank and score', async () => {
    await standAt(80);

    const facts = await offer();

    const [row] = await offers();
    expect(row).toMatchObject({
      status: 'waiting',
      seasonId,
      ownStrengthRank: 12,
      jobScore: 80,
      wins: 3,
      losses: 14,
      answeredAt: null,
    });
    expect(['team-kc', 'team-buf']).toContain(row!.teamId);
    expect(row!.strengthRank).toBe(ranks.get(row!.teamId));
    expect(row!.goal).toBe(goalForRank(row!.strengthRank));
    expect(facts).toEqual({ rankGap: 12 - row!.strengthRank, jobScore: 80 });
  });

  it('gives the offer a v4 id from the uuid package', async () => {
    await standAt(80);

    await offer();

    expect((await offers())[0]!.id).toBe('fixed-offer-id');
  });

  it('makes none under the minimum score, or when no team fired', async () => {
    await standAt(EMPLOYED_OFFER.MIN_SCORE - 1);

    expect(await offer()).toBeNull();
    expect(await offers()).toHaveLength(0);
  });

  it('makes none when no AI team fired', async () => {
    await standAt(80);

    expect(await offer([])).toBeNull();
    expect(await offers()).toHaveLength(0);
  });

  it('makes none for a career with an open dismissal', async () => {
    await standAt(80);
    await db.insert(careerDismissals).values({
      id: 'open',
      careerId,
      seasonId,
      teamId: OWN,
      week: 17,
      reason: 'black_monday',
      owner: 10,
      fans: 10,
      lockerRoom: 10,
      jobScore: 10,
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    });

    expect(await offer()).toBeNull();
    expect(await offers()).toHaveLength(0);
  });

  it('adds none the second time and always picks the same team for the same season', async () => {
    await standAt(80);
    await offer();
    const [first] = await offers();

    expect(await offer()).toBeNull();
    expect(await offers()).toHaveLength(1);

    await db.delete(careerEmployedOffers);
    await offer([firing('team-buf'), firing('team-kc')]);
    expect((await offers())[0]!.teamId).toBe(first!.teamId);
  });
});
