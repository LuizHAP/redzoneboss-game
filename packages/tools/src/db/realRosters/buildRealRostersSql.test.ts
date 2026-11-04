import { playerStats, players, seasons } from '@endzone/database/schema/schema';
import { count, eq, like, sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { buildRealRostersSql } from './buildRealRostersSql';
import type { ImportedPlayer } from './types';

import type { Database } from '@/db/connection';
import { initTestDatabase } from '@/tests/testDatabase';

const player = (id: string, teamId: string, overrides: Partial<ImportedPlayer> = {}) =>
  ({
    id,
    firstName: "D'Andre",
    lastName: 'Swift',
    position: 'RB',
    teamId,
    number: 4,
    age: 27,
    height: 70,
    weight: 215,
    college: 'Georgia',
    photoUrl: null,
    experience: 6,
    overallRating: 80,
    salary: 8_000_000,
    contractYears: 2,
    status: 'active',
    isStarter: true,
    depthChartPosition: 1,
    ...overrides,
  }) satisfies ImportedPlayer;

async function apply(db: Database, migration: string): Promise<void> {
  for (const statement of migration.split('--> statement-breakpoint')) {
    await db.execute(sql.raw(statement));
  }
}

// The database the migrations build already holds the real rosters; these tests start from one
// generated player, the way every database looked before the first import.
async function startFromGeneratedPlayer(db: Database): Promise<void> {
  await db.delete(players);
  await db
    .insert(players)
    .values({ ...player('player-chi-001', 'team-chi'), firstName: 'Made', lastName: 'Up' });
}

async function statsFor(db: Database, playerId: string): Promise<number> {
  const [season] = await db.select({ id: seasons.id }).from(seasons).limit(1);
  await db.insert(playerStats).values({ playerId, seasonId: season!.id, gamesPlayed: 3 });
  return (await db.select({ rows: count() }).from(playerStats))[0]!.rows;
}

describe('buildRealRostersSql', () => {
  it('replaces the generated players and their stats with the real ones', async () => {
    const db = await initTestDatabase();
    await startFromGeneratedPlayer(db);
    await statsFor(db, 'player-chi-001');

    await apply(db, buildRealRostersSql([player('00-0036410', 'team-chi')]));

    expect(
      await db.select({ rows: count() }).from(players).where(like(players.id, 'player-%'))
    ).toEqual([{ rows: 0 }]);
    expect(await db.select({ rows: count() }).from(playerStats)).toEqual([{ rows: 0 }]);
    expect(await db.select().from(players)).toMatchObject([
      { id: '00-0036410', firstName: "D'Andre", teamId: 'team-chi', overallRating: 80 },
    ]);
  });

  it('moves a player who changed teams and frees one who left, keeping their stats', async () => {
    const db = await initTestDatabase();
    await startFromGeneratedPlayer(db);
    await apply(
      db,
      buildRealRostersSql([player('mover', 'team-chi'), player('leaver', 'team-chi')])
    );
    await statsFor(db, 'leaver');

    const refresh = buildRealRostersSql([player('mover', 'team-kc', { overallRating: 82 })]);
    await apply(db, refresh);
    await apply(db, refresh);

    const rows = await db.select().from(players).orderBy(players.id);
    expect(rows).toMatchObject([
      { id: 'leaver', teamId: null, status: 'free_agent', isStarter: false },
      { id: 'mover', teamId: 'team-kc', overallRating: 82, status: 'active' },
    ]);
    expect(
      await db.select({ rows: count() }).from(playerStats).where(eq(playerStats.playerId, 'leaver'))
    ).toEqual([{ rows: 1 }]);
  });

  it('writes the photo link, and keeps it when the import runs again', async () => {
    const db = await initTestDatabase();
    await startFromGeneratedPlayer(db);
    const link = 'https://static.www.nfl.com/image/upload/f_auto,q_auto/league/abc123';
    const migration = buildRealRostersSql([
      player('with-photo', 'team-chi', { photoUrl: link }),
      player('without-photo', 'team-chi'),
    ]);

    await apply(db, migration);
    await apply(db, migration);

    const rows = await db.select().from(players).orderBy(players.id);
    expect(rows).toMatchObject([
      { id: 'with-photo', photoUrl: link },
      { id: 'without-photo', photoUrl: null },
    ]);
  });
});
