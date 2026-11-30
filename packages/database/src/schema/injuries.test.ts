import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { decidedPlays, games } from './schema';
import { expectDatabaseError } from '../testing/expectDatabaseError';
import { createTestDatabase } from '../testing/testDatabase';
import type { Database } from '../types';

const OWNER = '5c1a0000-0000-4000-8000-000000000d01';
const CAREER = 'career-injury-test';
const SEASON = 'season-injury-test';

describe('the injuries table', () => {
  let db: Database;
  let gameId: string;
  let playerId: string;
  let teamId: string;

  function insertInjury(id: string, name = 'knee', status = 'open', player = playerId) {
    return db.execute(
      sql`insert into injuries (id, career_id, season_id, game_id, player_id, team_id, week, name,
            weeks_out, weeks_left, counted_week, status, starter)
          values (${id}, ${CAREER}, ${SEASON}, ${gameId}, ${player}, ${teamId}, 3, ${name}, 4, 4,
            3, ${status}, true)`
    );
  }

  beforeEach(async () => {
    db = await createTestDatabase();
    await db.execute(
      sql`insert into auth.users (id, email) values (${OWNER}, 'owner@example.test')`
    );
    await db.execute(
      sql`insert into careers (id, user_id, team_id) values (${CAREER}, ${OWNER}, 'team-lac')`
    );
    await db.execute(
      sql`insert into seasons (id, year, career_id, name)
          values (${SEASON}, 2026, ${CAREER}, '2026 Season')`
    );
    const game = (
      await db.select({ id: games.id, home: games.homeTeamId }).from(games).limit(1)
    )[0]!;
    gameId = game.id;
    teamId = game.home;
    const rows = (await db.execute(sql`select id from players limit 2`)) as unknown as {
      rows: { id: string }[];
    };
    playerId = rows.rows[0]!.id;
  });

  it('writes a row with the open defaults', async () => {
    await insertInjury('inj-1');

    const { rows } = (await db.execute(
      sql`select status, season_ending, ir_week from injuries where id = 'inj-1'`
    )) as unknown as { rows: Array<{ status: string; season_ending: boolean; ir_week: null }> };
    expect(rows[0]).toEqual({ status: 'open', season_ending: false, ir_week: null });
  });

  it('keeps one injury per game and player', async () => {
    await insertInjury('inj-1');

    await expectDatabaseError(insertInjury('inj-2'), /injuries_game_player_key/);
  });

  it('refuses a name and a status outside the lists', async () => {
    await expectDatabaseError(insertInjury('inj-1', 'sprain'), /injuries_name_check/);
    await expectDatabaseError(insertInjury('inj-2', 'knee', 'gone'), /injuries_status_check/);
  });

  it('gives a decided play a nullable injuries column', async () => {
    await db.insert(decidedPlays).values({
      gameId,
      ordinal: 0,
      elapsedStart: 0,
      row: {},
      homeScore: 0,
      awayScore: 0,
      quarter: 1,
      timeRemaining: 900,
    });

    const [play] = await db.select().from(decidedPlays);
    expect(play?.injuries).toBeNull();

    await db.update(decidedPlays).set({ injuries: [{ playerId: 'p' }] });
    const [after] = await db.select().from(decidedPlays);
    expect(after?.injuries).toEqual([{ playerId: 'p' }]);
  });
});
