import { careers } from '@endzone/database/schema/careers';
import { seasonCardCreations, seasonCards } from '@endzone/database/schema/seasonCards';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { createSeasonCard } from './createSeasonCard';
import { deleteSeasonCard } from './deleteSeasonCard';
import type { CreateSeasonCardInput } from './types';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';

let db: Database;

async function completedCareer(teamId: string): Promise<CreateSeasonCardInput> {
  const career = await careerSeasonForTest(db, teamId);
  const [owner] = await db
    .select({ userId: careers.userId })
    .from(careers)
    .where(eq(careers.id, career.id));
  await db.execute(sql`update seasons set status = 'completed' where id = ${career.seasonId}`);
  return {
    userId: owner!.userId!,
    username: 'mestre_do_blitz',
    careerId: career.id,
    seasonId: career.seasonId,
    teamId,
  };
}

describe('deleting a season card', () => {
  let input: CreateSeasonCardInput;

  beforeEach(async () => {
    db = await createTestDatabase();
    input = await completedCareer('team-lac');
  });

  it("deletes the owner's card and keeps the creation count", async () => {
    const { card } = await createSeasonCard(db, input);

    expect(await deleteSeasonCard(db, card.id, input.userId)).toBe(true);
    expect(await db.select().from(seasonCards)).toEqual([]);
    expect(await db.select().from(seasonCardCreations)).toHaveLength(1);
  });

  it("refuses another account's delete and keeps the card", async () => {
    const other = await completedCareer('team-gb');
    const { card } = await createSeasonCard(db, input);

    expect(await deleteSeasonCard(db, card.id, other.userId)).toBe(false);
    expect(await db.select({ id: seasonCards.id }).from(seasonCards)).toEqual([{ id: card.id }]);
  });

  it('gives the card made again a new id', async () => {
    const first = await createSeasonCard(db, input);
    await deleteSeasonCard(db, first.card.id, input.userId);

    const again = await createSeasonCard(db, input);

    expect(again.created).toBe(true);
    expect(again.card.id).not.toBe(first.card.id);
  });
});
