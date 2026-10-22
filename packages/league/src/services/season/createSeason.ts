import { gameSettings, seasons, type Season } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { and, eq, isNull } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

import type { CreateSeasonRequest } from './types';

async function pinCurrentSeason(db: Database, seasonId: string, now: string): Promise<void> {
  const [settings] = await db
    .select()
    .from(gameSettings)
    .where(eq(gameSettings.id, 'default'))
    .limit(1);
  if (settings === undefined) {
    await db.insert(gameSettings).values({
      id: 'default',
      currentSeasonId: seasonId,
      localStorageMigrated: false,
      createdAt: now,
      updatedAt: now,
    });
    return;
  }
  await db
    .update(gameSettings)
    .set({ currentSeasonId: seasonId, updatedAt: now })
    .where(eq(gameSettings.id, 'default'));
}

export async function createSeason(
  db: Database,
  request: CreateSeasonRequest
): Promise<{ season: Season; created: boolean }> {
  const seasonYear = request.year ?? new Date().getFullYear();
  const seasonName = request.name ?? `${seasonYear} NFL Season`;

  const [existing] = await db
    .select()
    .from(seasons)
    .where(and(eq(seasons.year, seasonYear), isNull(seasons.careerId)))
    .limit(1);
  if (existing !== undefined) {
    return { season: existing, created: false };
  }

  const seasonId = uuidv4();
  const now = new Date().toISOString();
  await db.insert(seasons).values({
    id: seasonId,
    year: seasonYear,
    name: seasonName,
    status: 'upcoming',
    currentWeek: 0,
    totalWeeks: 18,
    createdAt: now,
    updatedAt: now,
  });
  const [created] = await db.select().from(seasons).where(eq(seasons.id, seasonId)).limit(1);
  if (request.setAsCurrent === true) {
    await pinCurrentSeason(db, seasonId, now);
  }
  if (created === undefined) {
    throw new Error('Failed to create season');
  }
  return { season: created, created: true };
}
