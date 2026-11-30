import { injuries } from '@endzone/database/schema/injuries';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import type { GameInjury } from '@endzone/shared/types/injury';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  insertInjuries,
  openInjuredPlayerIds,
  openInjuriesOfPlayers,
  openInjuryOfPlayer,
  weekInjuries,
} from './injuryRows';
import { startCareer } from '../../services/career/startCareer';
import { accountForTest } from '../../testing/accountForTest';
import { rowsForTest } from '../../testing/rowsForTest';

const USER = '5c1a0000-0000-4000-8000-0000000000a1';
const OTHER = '5c1a0000-0000-4000-8000-0000000000a2';

let db: Database;
let career: Awaited<ReturnType<typeof startCareer>>;
let otherCareer: Awaited<ReturnType<typeof startCareer>>;
let game: { id: string; seasonId: string; week: number };
let otherGame: { id: string; seasonId: string; week: number };
let playerIds: string[];

function hurt(playerId: string, overrides: Partial<GameInjury> = {}): GameInjury {
  return {
    playerId,
    playerName: 'A Player',
    teamId: career.teamId,
    position: 'WR',
    name: 'hamstring',
    weeks: 5,
    starter: true,
    playCount: 12,
    ...overrides,
  };
}

async function gameOf(seasonId: string) {
  const [row] = await rowsForTest<{ id: string }>(
    db,
    sql`select id from games where season_id = ${seasonId} and week = 3 order by id limit 1`
  );
  return { id: row!.id, seasonId, week: 3 };
}

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, USER);
  await accountForTest(db, OTHER);
  career = await startCareer(db, USER, 'team-cin');
  otherCareer = await startCareer(db, OTHER, 'team-gb');
  game = await gameOf(career.seasonId);
  otherGame = await gameOf(otherCareer.seasonId);
  const rows = await rowsForTest<{ id: string }>(
    db,
    sql`select id from players where career_id is null and position = 'WR' order by id limit 3`
  );
  playerIds = rows.map((row) => row.id);
});

describe('insertInjuries', () => {
  it('writes a row per injury with the weeks left and the counted week', async () => {
    const written = await insertInjuries(db, game, career.id, [
      hurt(playerIds[0]!),
      hurt(playerIds[1]!, { weeks: null, name: 'torn ACL' }),
    ]);

    expect(written).toBe(2);
    const rows = await db.select().from(injuries).where(eq(injuries.careerId, career.id));
    const timed = rows.find((row) => row.playerId === playerIds[0])!;
    const ending = rows.find((row) => row.playerId === playerIds[1])!;
    expect(timed).toMatchObject({ weeksOut: 5, weeksLeft: 5, countedWeek: 3, seasonEnding: false });
    expect(ending).toMatchObject({ weeksOut: 0, weeksLeft: 0, seasonEnding: true, status: 'open' });
  });

  it('writes nothing the second time', async () => {
    await insertInjuries(db, game, career.id, [hurt(playerIds[0]!)]);

    expect(await insertInjuries(db, game, career.id, [hurt(playerIds[0]!)])).toBe(0);
  });
});

describe('the reads', () => {
  beforeEach(async () => {
    await insertInjuries(db, game, career.id, [
      hurt(playerIds[0]!),
      hurt(playerIds[1]!, { weeks: null, name: 'torn ACL' }),
    ]);
    await insertInjuries(db, otherGame, otherCareer.id, [
      hurt(playerIds[2]!, { teamId: otherCareer.teamId }),
    ]);
    await db.execute(
      sql`update injuries set status = 'healed' where career_id = ${career.id} and player_id = ${playerIds[1]}`
    );
  });

  it('lists the open injured players of the career only', async () => {
    expect([...(await openInjuredPlayerIds(db, career.id))]).toEqual([playerIds[0]]);
    expect([...(await openInjuredPlayerIds(db, otherCareer.id))]).toEqual([playerIds[2]]);
  });

  it('reads the open injuries of a team with the return week', async () => {
    const [injury] = await openInjuriesOfPlayers(db, career.id, [playerIds[0]!, playerIds[1]!], {
      seasonId: career.seasonId,
      week: 4,
    });

    expect(injury).toMatchObject({
      playerId: playerIds[0],
      weeksLeft: 5,
      returnWeek: 9,
      seasonEnding: false,
      irWeeksLeft: null,
    });
  });

  it('reads the injuries of the players asked for, wherever they were hurt', async () => {
    await db.execute(
      sql`update injuries set team_id = 'team-cin' where player_id = ${playerIds[0]}`
    );

    const found = await openInjuriesOfPlayers(db, career.id, [playerIds[0]!], {
      seasonId: career.seasonId,
      week: 4,
    });

    expect(found.map((injury) => injury.playerId)).toEqual([playerIds[0]]);
  });

  it('gives a season-ending injury no return week', async () => {
    await db.execute(
      sql`update injuries set status = 'open' where career_id = ${career.id} and player_id = ${playerIds[1]}`
    );

    const found = await openInjuryOfPlayer(db, career.id, playerIds[1]!, {
      seasonId: career.seasonId,
      week: 4,
    });

    expect(found).toMatchObject({ seasonEnding: true, returnWeek: null });
  });

  it('counts the weeks left on IR for a row of the current season', async () => {
    await db.execute(
      sql`update injuries set ir_week = 3 where career_id = ${career.id} and player_id = ${playerIds[0]}`
    );

    const found = await openInjuryOfPlayer(db, career.id, playerIds[0]!, {
      seasonId: career.seasonId,
      week: 5,
    });

    expect(found?.irWeeksLeft).toBe(2);
  });

  it('reads the week injuries with the drawn weeks', async () => {
    const found = await weekInjuries(db, career.seasonId, 3);

    expect(found).toHaveLength(2);
    expect(found.map((row) => [row.playerId, row.weeksOut, row.returnWeek, row.position])).toEqual(
      expect.arrayContaining([
        [playerIds[0], 5, 9, 'WR'],
        [playerIds[1], null, null, 'WR'],
      ])
    );
  });
});
