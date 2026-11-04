import {
  featureFlags,
  games,
  leagueIdentity,
  players,
  seasons,
  stadiums,
  teams,
  users,
} from '@endzone/database/schema/schema';
import { asc, eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { applyDemoLeague } from './applyDemoLeague';
import { demoLeagueIdentity } from './demoLeagueIdentity';
import { generateDemoPlayerNames } from './demoPlayerNames';
import { demoTeams } from './demoTeams';
import { readRealMarks } from './readRealMarks';

import type { Database } from '@/db/connection';
import { teamsData } from '@/db/seeds/data/teams';
import { initTestDatabase } from '@/tests/testDatabase';

const USER_ID = '6f1c2b3a-0000-4000-8000-000000000057';

async function snapshot(db: Database) {
  return {
    teams: await db.select().from(teams).orderBy(asc(teams.id)),
    stadiums: await db.select().from(stadiums).orderBy(asc(stadiums.id)),
    players: await db
      .select({ id: players.id, firstName: players.firstName, lastName: players.lastName })
      .from(players)
      .orderBy(asc(players.id)),
    seasons: await db.select({ id: seasons.id, name: seasons.name }).from(seasons),
    identity: await db.select().from(leagueIdentity),
    flags: await db
      .select({ key: featureFlags.key, enabled: featureFlags.enabled })
      .from(featureFlags),
    games: await db.select({ id: games.id }).from(games).orderBy(asc(games.id)),
    favoriteTeam: await db
      .select({ teamId: users.favoriteTeamId })
      .from(users)
      .where(eq(users.id, USER_ID)),
  };
}

describe('applyDemoLeague', () => {
  let db: Database;

  beforeEach(async () => {
    db = await initTestDatabase();
    await db.execute(
      sql`insert into auth.users (id, email) values (${USER_ID}, 'coach@example.test')`
    );
    await db.update(users).set({ favoriteTeamId: 'team-gb' }).where(eq(users.id, USER_ID));
  });

  it('gives every team its demo city and abbreviation, with no nickname and its real colors', async () => {
    await applyDemoLeague(db);

    const rows = await db.select().from(teams);
    expect(rows).toHaveLength(32);
    for (const demo of demoTeams) {
      const real = teamsData.find((team) => team.id === demo.id)!;
      expect(rows.find((row) => row.id === demo.id)).toMatchObject({
        city: demo.city,
        name: demo.city,
        abbreviation: demo.abbreviation,
        primaryColor: real.primaryColor,
        secondaryColor: real.secondaryColor,
      });
    }
  });

  it('takes every real logo away, the demo cannot show one', async () => {
    expect((await db.select({ logoUrl: teams.logoUrl }).from(teams))[0]?.logoUrl).toMatch(
      /^\/teamLogos\//
    );

    await applyDemoLeague(db);

    const logos = await db.select({ logoUrl: teams.logoUrl }).from(teams);
    expect(logos.filter((row) => row.logoUrl !== null)).toEqual([]);
  });

  it('renames the stadiums and moves Orange County to Anaheim', async () => {
    const before = await db.select().from(stadiums).where(eq(stadiums.id, 'stadium-buf'));

    await applyDemoLeague(db);

    const rows = await db.select().from(stadiums);
    for (const demo of demoTeams) {
      expect(rows.find((row) => row.id === demo.stadiumId)?.name).toBe(demo.stadiumName);
    }
    expect(rows.find((row) => row.id === 'stadium-lac')?.city).toBe('Anaheim');
    expect(rows.find((row) => row.id === 'stadium-buf')?.city).toBe(before[0]?.city);
  });

  it('gives every player a demo name', async () => {
    await applyDemoLeague(db);

    const rows = await db
      .select({ playerId: players.id, firstName: players.firstName, lastName: players.lastName })
      .from(players)
      .orderBy(asc(players.id));
    const expected = generateDemoPlayerNames(
      rows.map((row) => row.playerId),
      readRealMarks().athleteNames
    );
    expect(rows).toHaveLength(2536);
    expect(rows).toEqual(expected);
  });

  it('takes every real photo away, the demo renames the players', async () => {
    const [before] = await db
      .select({ withPhoto: sql<number>`count(${players.photoUrl})::int` })
      .from(players);
    expect(before?.withPhoto).toBeGreaterThan(0);

    await applyDemoLeague(db);

    const [after] = await db
      .select({ left: sql<number>`count(${players.photoUrl})::int` })
      .from(players);
    expect(after?.left).toBe(0);
  });

  it('names the season, the league and its final, and opens the game', async () => {
    await applyDemoLeague(db);

    const [season] = await db.select().from(seasons).where(eq(seasons.id, 'season-2026'));
    expect(season?.name).toBe('2026 Redzone League Season');
    expect(await db.select().from(leagueIdentity)).toEqual([
      expect.objectContaining({ id: 'default', ...demoLeagueIdentity }),
    ]);
    const [flag] = await db.select().from(featureFlags).where(eq(featureFlags.key, 'game'));
    expect(flag?.enabled).toBe(true);
  });

  it('keeps every id, the games and the coach franchise', async () => {
    const before = await snapshot(db);

    await applyDemoLeague(db);

    const after = await snapshot(db);
    expect(after.teams.map((team) => team.id)).toEqual(before.teams.map((team) => team.id));
    expect(after.stadiums.map((row) => row.id)).toEqual(before.stadiums.map((row) => row.id));
    expect(after.players.map((row) => row.id)).toEqual(before.players.map((row) => row.id));
    expect(after.games).toEqual(before.games);
    expect(after.favoriteTeam).toEqual([{ teamId: 'team-gb' }]);
  });

  it('changes nothing when it runs again', async () => {
    await applyDemoLeague(db);
    const once = await snapshot(db);

    await applyDemoLeague(db);

    expect(await snapshot(db)).toEqual(once);
  });

  it('leaves every row as it was when a team is missing', async () => {
    const before = await snapshot(db);
    const missing = { ...demoTeams[0]!, id: 'team-missing', abbreviation: 'MSG' };

    await expect(
      applyDemoLeague(db, { teams: [...demoTeams, missing], identity: demoLeagueIdentity })
    ).rejects.toThrow('team-missing');

    expect(await snapshot(db)).toEqual(before);
  });
});
