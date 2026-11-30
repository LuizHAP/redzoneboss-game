import type { Database } from '@endzone/database/types';
import type { GameInjury } from '@endzone/shared/types/injury';
import { sql } from 'drizzle-orm';

import { careerSeasonForTest } from './careerSeasonForTest';
import { rowsForTest } from './rowsForTest';
import { insertInjuries } from '../repositories/injury/injuryRows';

export function injuryForTest(playerId: string, overrides: Partial<GameInjury> = {}): GameInjury {
  return {
    playerId,
    playerName: 'A Player',
    teamId: 'team-gb',
    position: 'WR',
    name: 'ankle',
    weeks: 2,
    starter: true,
    playCount: 10,
    ...overrides,
  };
}

// A career on team-gb, and the ids of three players of its team to hurt.
export async function careerForInjuries(db: Database) {
  const career = await careerSeasonForTest(db);
  const players = await rowsForTest<{ id: string }>(
    db,
    sql`select id from players where career_id is null and team_id = ${career.teamId} and position = 'WR' order by id limit 3`
  );
  return { career, playerIds: players.map((player) => player.id) };
}

export async function gameOfWeek(db: Database, seasonId: string, week: number) {
  const [game] = await rowsForTest<{ id: string }>(
    db,
    sql`select id from games where season_id = ${seasonId} and week = ${week} order by id limit 1`
  );
  return { id: game!.id, seasonId, week };
}

export async function hurtInWeek(
  db: Database,
  career: { id: string; seasonId: string },
  week: number,
  list: GameInjury[]
): Promise<void> {
  await insertInjuries(db, await gameOfWeek(db, career.seasonId, week), career.id, list);
}
