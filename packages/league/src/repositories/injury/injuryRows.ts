import { injuries } from '@endzone/database/schema/injuries';
import { players } from '@endzone/database/schema/players';
import type { Database } from '@endzone/database/types';
import type { GameInjury } from '@endzone/shared/types/injury';
import { and, eq, inArray } from 'drizzle-orm';

import { toOpenInjury } from './openInjuryOf';
import type { CurrentWeek, OpenInjury } from './types';
import type { WeekInjury } from '../../domains/news/types';

export async function insertInjuries(
  tx: Database,
  game: { id: string; seasonId: string; week: number },
  careerId: string,
  list: GameInjury[]
): Promise<number> {
  if (list.length === 0) return 0;
  const written = await tx
    .insert(injuries)
    .values(
      list.map((injury) => {
        const seasonEnding = injury.weeks === null;
        const weeks = injury.weeks ?? 0;
        return {
          id: crypto.randomUUID(),
          careerId,
          seasonId: game.seasonId,
          gameId: game.id,
          playerId: injury.playerId,
          teamId: injury.teamId,
          week: game.week,
          name: injury.name,
          seasonEnding,
          weeksOut: weeks,
          weeksLeft: weeks,
          countedWeek: game.week,
          starter: injury.starter,
        };
      })
    )
    .onConflictDoNothing({ target: [injuries.gameId, injuries.playerId] })
    .returning({ id: injuries.id });
  return written.length;
}

export async function openInjuredPlayerIds(db: Database, careerId: string): Promise<Set<string>> {
  const rows = await db
    .select({ playerId: injuries.playerId })
    .from(injuries)
    .where(and(eq(injuries.careerId, careerId), eq(injuries.status, 'open')));
  return new Set(rows.map((row) => row.playerId));
}

// By the players on the team now: a player traded in keeps the injury he came with.
export async function openInjuriesOfPlayers(
  db: Database,
  careerId: string,
  playerIds: string[],
  current: CurrentWeek
): Promise<OpenInjury[]> {
  if (playerIds.length === 0) return [];
  const rows = await db
    .select()
    .from(injuries)
    .where(
      and(
        eq(injuries.careerId, careerId),
        inArray(injuries.playerId, playerIds),
        eq(injuries.status, 'open')
      )
    );
  return rows.map((row) => toOpenInjury(row, current));
}

export async function openInjuryOfPlayer(
  db: Database,
  careerId: string,
  playerId: string,
  current: CurrentWeek
): Promise<OpenInjury | null> {
  const [row] = await db
    .select()
    .from(injuries)
    .where(
      and(
        eq(injuries.careerId, careerId),
        eq(injuries.playerId, playerId),
        eq(injuries.status, 'open')
      )
    )
    .limit(1);
  return row ? toOpenInjury(row, current) : null;
}

// The player's injury of this season, open or healed, that decides when he may leave injured reserve.
export async function seasonInjuryOfPlayer(
  db: Database,
  careerId: string,
  playerId: string,
  current: CurrentWeek
): Promise<OpenInjury | null> {
  const rows = await db
    .select()
    .from(injuries)
    .where(
      and(
        eq(injuries.careerId, careerId),
        eq(injuries.playerId, playerId),
        eq(injuries.seasonId, current.seasonId)
      )
    );
  const decisive =
    rows.find((row) => row.status === 'open') ?? rows.find((row) => row.irWeek !== null);
  return decisive ? toOpenInjury(decisive, current) : null;
}

export async function weekInjuries(
  db: Database,
  seasonId: string,
  week: number
): Promise<WeekInjury[]> {
  const rows = await db
    .select({ row: injuries, position: players.position })
    .from(injuries)
    .innerJoin(players, eq(players.id, injuries.playerId))
    .where(and(eq(injuries.seasonId, seasonId), eq(injuries.week, week)));
  return rows.map(({ row, position }) => ({
    id: row.id,
    gameId: row.gameId,
    playerId: row.playerId,
    teamId: row.teamId,
    position,
    name: row.name,
    weeksOut: row.seasonEnding ? null : row.weeksOut,
    returnWeek: row.seasonEnding ? null : row.week + row.weeksOut + 1,
    starter: row.starter,
  }));
}
