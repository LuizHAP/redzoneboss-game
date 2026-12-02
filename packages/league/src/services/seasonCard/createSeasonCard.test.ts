import { careers } from '@endzone/database/schema/careers';
import { seasonCardCreations, seasonCards } from '@endzone/database/schema/seasonCards';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { createSeasonCard } from './createSeasonCard';
import type { CreateSeasonCardInput } from './types';
import { deleteOwnedSeasonCard } from '../../repositories/seasonCard/seasonCardRows';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { employedOfferForTest } from '../../testing/employedOfferForTest';

const NOW = new Date('2027-02-10T12:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;

let db: Database;

async function careerInput(teamId: string): Promise<CreateSeasonCardInput> {
  const career = await careerSeasonForTest(db, teamId);
  const [owner] = await db
    .select({ userId: careers.userId })
    .from(careers)
    .where(eq(careers.id, career.id));
  return {
    userId: owner!.userId!,
    username: 'mestre_do_blitz',
    careerId: career.id,
    seasonId: career.seasonId,
    teamId,
  };
}

async function completeSeason(input: CreateSeasonCardInput, finish: string | null = 'champion') {
  await db.execute(sql`update seasons set status = 'completed' where id = ${input.seasonId}`);
  await db.execute(
    sql`update team_stats set wins = 12, losses = 4, ties = 1, points_for = 410,
          points_against = 320, playoff_finish = ${finish}
        where team_id = ${input.teamId} and season_id = ${input.seasonId}`
  );
}

const storedCards = () => db.select().from(seasonCards);

describe('creating a season card', () => {
  let input: CreateSeasonCardInput;

  beforeEach(async () => {
    db = await createTestDatabase();
    input = await careerInput('team-lac');
  });

  it("freezes the season's facts under an unguessable id, the team by its city only", async () => {
    await completeSeason(input);

    const { card, created } = await createSeasonCard(db, input, NOW);

    expect(created).toBe(true);
    expect(card.id).toMatch(/^[A-Za-z0-9_-]{22}$/);
    const [stored] = await storedCards();
    expect(stored).toEqual(
      expect.objectContaining({
        id: card.id,
        userId: input.userId,
        careerId: input.careerId,
        seasonId: input.seasonId,
        username: 'mestre_do_blitz',
        year: 2026,
        wins: 12,
        losses: 4,
        ties: 1,
        pointsFor: 410,
        pointsAgainst: 320,
        finish: 'champion',
        city: 'Orange County',
        rankingPosition: null,
      })
    );
  });

  it('says the team missed the playoffs when it has no playoff finish', async () => {
    await completeSeason(input, null);

    expect((await createSeasonCard(db, input, NOW)).card.finish).toBe('missed');
  });

  it("keeps the coach's position on the career board", async () => {
    await completeSeason(input);
    await db.execute(sql`
      insert into career_game_points (id, career_id, user_id, season_id, team_id, game_id,
        season_week, playoff, base, bonus, multiplier, rating_gap, points)
      select 'pts-card', ${input.careerId}, ${input.userId}, ${input.seasonId}, ${input.teamId},
        id, 1, false, 10, 0, 1, 0, 10
      from games where season_id = ${input.seasonId} limit 1`);

    expect((await createSeasonCard(db, input, NOW)).card.rankingPosition).toBe(1);
  });

  it('refuses a season that is not over and stores nothing', async () => {
    await expect(createSeasonCard(db, input, NOW)).rejects.toMatchObject({
      message: 'The season is not over yet',
      statusCode: 409,
    });
    expect(await storedCards()).toEqual([]);
  });

  it('refuses the season of another career', async () => {
    const other = await careerInput('team-gb');
    await completeSeason(other);

    await expect(
      createSeasonCard(db, { ...input, seasonId: other.seasonId }, NOW)
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(await storedCards()).toEqual([]);
  });

  it('answers the existing card again instead of making a second one', async () => {
    await completeSeason(input);
    const first = await createSeasonCard(db, input, NOW);

    const second = await createSeasonCard(db, input, NOW);

    expect(second).toEqual({ card: first.card, created: false });
    expect(await storedCards()).toHaveLength(1);
  });

  it('makes one card from two requests at once', async () => {
    await completeSeason(input);

    const answers = await Promise.all([
      createSeasonCard(db, input, NOW),
      createSeasonCard(db, input, NOW),
    ]);

    expect(await storedCards()).toHaveLength(1);
    expect(answers.map((answer) => answer.created).sort()).toEqual([false, true]);
  });

  it('refuses the 11th creation in 24 hours even after deletions, and allows it a day later', async () => {
    await completeSeason(input);
    for (let made = 0; made < 10; made += 1) {
      const { card } = await createSeasonCard(db, input, NOW);
      await deleteOwnedSeasonCard(db, card.id, input.userId);
    }

    await expect(createSeasonCard(db, input, NOW)).rejects.toMatchObject({
      message: 'Too many cards today. Try again tomorrow.',
      statusCode: 429,
    });
    expect(await storedCards()).toEqual([]);

    const later = new Date(NOW.getTime() + DAY + 60 * 60 * 1000);
    expect((await createSeasonCard(db, input, later)).created).toBe(true);
    expect(await db.select().from(seasonCardCreations)).toEqual([
      expect.objectContaining({ userId: input.userId }),
    ]);
  });

  it('reads the team the career played the season with once a taken offer moved it', async () => {
    await completeSeason(input);
    await db.execute(
      sql`insert into career_job_standings (id, career_id, season_id, team_id, game_id, week, owner, fans, locker_room, owner_delta, fans_delta, locker_room_delta, job_score)
          select 'stand-card', ${input.careerId}, ${input.seasonId}, ${input.teamId}, id, 1, 60, 60, 60, 0, 0, 0, 60
          from games where season_id = ${input.seasonId} limit 1`
    );
    await employedOfferForTest(db, input.careerId, input.seasonId, {
      status: 'taken',
      movedAt: NOW.toISOString(),
    });
    await db.update(careers).set({ teamId: 'team-kc' }).where(eq(careers.id, input.careerId));

    const { card } = await createSeasonCard(db, { ...input, teamId: 'team-kc' }, NOW);

    expect(card).toMatchObject({ city: 'Orange County', wins: 12, losses: 4, finish: 'champion' });
  });
});
