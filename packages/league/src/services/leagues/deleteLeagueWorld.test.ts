import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { deleteLeagueWorld } from './deleteLeagueWorld';
import { accountForTest } from '../../testing/accountForTest';
import { careerWithEverythingForTest } from '../../testing/careerWithEverythingForTest';
import { countRowsForTest } from '../../testing/countRowsForTest';
import { leagueForTest } from '../../testing/leagueForTest';
import { rowsForTest } from '../../testing/rowsForTest';

const OWNER = '5c1a0000-0000-4000-8000-0000000005a1';
const MEMBER = '5c1a0000-0000-4000-8000-0000000005a2';
const OTHER = '5c1a0000-0000-4000-8000-0000000005a3';
const SOLO = '5c1a0000-0000-4000-8000-0000000005a4';

const WORLD_TABLES = [
  'career_players',
  'careers',
  'decided_plays',
  'games',
  'injuries',
  'league_news',
  'live_games',
  'plays',
  'seasons',
  'team_game_stats',
  'team_stats',
];

let db: Database;

async function worldOf(userId: string, teamId: string) {
  const { active } = await careerWithEverythingForTest(db, userId, teamId);
  const { leagueId, groupId } = await leagueForTest(db, {
    ownerId: userId,
    seats: [{ userId, teamId }],
  });
  await db.execute(
    sql`update careers set user_id = null, league_id = ${leagueId} where id = ${active.id}`
  );
  return { leagueId, groupId, careerId: active.id, seasonId: active.seasonId };
}

async function snapshot(excludingCareer: string) {
  const [row] = await rowsForTest(
    db,
    sql`select
      (select jsonb_agg(c order by c.id) from careers c where c.id <> ${excludingCareer}) as careers,
      (select jsonb_agg(s order by s.id) from seasons s where s.career_id <> ${excludingCareer}) as seasons,
      (select jsonb_agg(p order by p.career_id, p.player_id) from career_players p
        where p.career_id <> ${excludingCareer}) as roster,
      (select jsonb_agg(g order by g.id) from games g
        where g.season_id not in (select id from seasons where career_id = ${excludingCareer})) as games,
      (select jsonb_agg(l order by l.id) from leagues l
        where l.id not in (select league_id from careers where id = ${excludingCareer})) as leagues`
  );
  return row;
}

async function worldRows(careerId: string, seasonId: string) {
  const rows = await rowsForTest<{ total: number }>(
    db,
    sql`select (
      (select count(*) from careers where id = ${careerId}) +
      (select count(*) from seasons where career_id = ${careerId}) +
      (select count(*) from career_players where career_id = ${careerId}) +
      (select count(*) from games where season_id = ${seasonId}) +
      (select count(*) from team_stats where season_id = ${seasonId})
    )::int as total`
  );
  return rows[0]!.total;
}

beforeEach(async () => {
  db = await createTestDatabase();
  for (const id of [OWNER, MEMBER, OTHER, SOLO]) await accountForTest(db, id);
});

describe('deleteLeagueWorld', () => {
  it('removes the world and the league and touches nothing else, row for row', async () => {
    await careerWithEverythingForTest(db, SOLO, 'team-buf');
    await worldOf(OTHER, 'team-kc');
    const world = await worldOf(OWNER, 'team-gb');
    const before = await snapshot(world.careerId);
    const counts = await countRowsForTest(db);
    expect(await worldRows(world.careerId, world.seasonId)).toBeGreaterThan(0);

    const result = await db.transaction((tx) => deleteLeagueWorld(tx, world.leagueId));

    expect(result).toEqual({ deleted: true });
    expect(await worldRows(world.careerId, world.seasonId)).toBe(0);
    expect(await snapshot(world.careerId)).toEqual(before);
    const after = await countRowsForTest(db);
    for (const table of WORLD_TABLES) {
      expect(after[table], table).toBeLessThan(counts[table]!);
    }
    expect(after.leagues).toBe(counts.leagues! - 1);
    expect(after.league_seats).toBe(counts.league_seats! - 1);
    expect(after.groups).toBe(counts.groups);
  });

  it('deletes a lobby league with no world through the group cascade', async () => {
    const { groupId } = await leagueForTest(db, { ownerId: MEMBER });

    await db.execute(sql`delete from groups where id = ${groupId}`);

    const [row] = await rowsForTest<{ total: number }>(
      db,
      sql`select count(*)::int as total from leagues`
    );
    expect(row!.total).toBe(0);
  });

  it('answers deleted false for an unknown league', async () => {
    expect(
      await db.transaction((tx) => deleteLeagueWorld(tx, '5c1a0000-0000-4000-8000-00000000ffff'))
    ).toEqual({ deleted: false });
  });
});
