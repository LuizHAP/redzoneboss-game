import type { DecidedPlay, NewPlay } from '@endzone/database/schema/schema';
import { decidedPlays, games, plays } from '@endzone/database/schema/schema';
import { formatSeconds } from '@endzone/engine/utils/timeFormatter';
import type { GameInjury } from '@endzone/shared/types/injury';
import { and, asc, eq, inArray, lt, sql } from 'drizzle-orm';

import type { WeekOf } from './types';
import type { Transaction } from '../../../repositories/game/iGameRepository';
import { finalizeGame } from '../../gameFinalization/gameFinalization';
import { recordGameInjuries } from '../../injury/recordGameInjuries';

const ROWS_PER_INSERT = 500;

/**
 * Moves the week's decided plays that started before `until` (game-clock seconds; everything
 * when it is not finite) into `plays`, puts each game where its last revealed play left it, and
 * finalizes a game revealed to its end, once.
 */
export async function revealWeekGames(tx: Transaction, week: WeekOf, until: number): Promise<void> {
  const startedBefore = Number.isFinite(until) ? lt(decidedPlays.elapsedStart, until) : undefined;
  const due = await tx
    .select({ play: decidedPlays })
    .from(decidedPlays)
    .innerJoin(games, eq(games.id, decidedPlays.gameId))
    .where(
      and(
        eq(games.seasonId, week.seasonId),
        eq(games.week, week.week),
        eq(decidedPlays.revealed, false),
        startedBefore
      )
    )
    .orderBy(asc(decidedPlays.gameId), asc(decidedPlays.ordinal));
  if (due.length === 0) return;

  const rows = due.map(({ play }) => play.row as NewPlay);
  for (let start = 0; start < rows.length; start += ROWS_PER_INSERT) {
    await tx.insert(plays).values(rows.slice(start, start + ROWS_PER_INSERT));
  }

  const lastByGame = new Map<string, DecidedPlay>();
  for (const { play } of due) lastByGame.set(play.gameId, play);
  await tx
    .update(decidedPlays)
    .set({ revealed: true })
    .where(
      and(
        inArray(decidedPlays.gameId, [...lastByGame.keys()]),
        eq(decidedPlays.revealed, false),
        startedBefore
      )
    );
  // Every game's score and clock in one statement: one round trip per snap instead of one per game.
  const positions = [...lastByGame].map(
    ([gameId, last]) =>
      sql`(${gameId}, ${last.homeScore}::int, ${last.awayScore}::int, ${last.quarter}::int, ${formatSeconds(last.timeRemaining)})`
  );
  await tx.execute(sql`
    update games set home_score = position.home, away_score = position.away,
      quarter = position.quarter, time_remaining = position.clock, updated_at = now()::text
    from (values ${sql.join(positions, sql`, `)}) as position (id, home, away, quarter, clock)
    where games.id = position.id
  `);
  for (const [gameId, last] of lastByGame) {
    if (last.isFinal) {
      await finalizeGame(gameId, { home: last.homeScore, away: last.awayScore }, tx);
      await recordGameInjuries(tx, gameId, (last.injuries as GameInjury[] | null) ?? []);
    }
  }
}
