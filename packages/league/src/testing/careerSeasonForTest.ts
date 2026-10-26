import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';

import { accountForTest } from './accountForTest';
import { startCareer } from '../services/career/startCareer';

let accounts = 0;

// A career on the base 2026 schedule, as a new player gets one.
export async function careerSeasonForTest(db: Database, teamId = 'team-gb') {
  accounts += 1;
  const userId = `5c1a0000-0000-4000-8000-${String(accounts).padStart(12, '0')}`;
  await accountForTest(db, userId);
  return startCareer(db, userId, teamId);
}

// Final regular-season records spread over the league, the same on every run.
export async function recordsForTest(db: Database, seasonId: string): Promise<void> {
  const rows = await db.select({ id: teams.id }).from(teams).orderBy(teams.id);
  for (const [index, team] of rows.entries()) {
    const wins = (index * 7) % 17;
    await db
      .update(teamStats)
      .set({ wins, losses: 16 - wins, pointsFor: 250 + wins * 12, pointsAgainst: 330 })
      .where(sql`${teamStats.teamId} = ${team.id} and ${teamStats.seasonId} = ${seasonId}`);
  }
}

export async function seasonRow(db: Database, seasonId: string) {
  const [row] = await db.select().from(seasons).where(eq(seasons.id, seasonId));
  return row!;
}
