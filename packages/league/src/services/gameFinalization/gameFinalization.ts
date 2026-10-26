import { games, plays, teamGameStats } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

import type { FinalScore, FinalizeGameResult } from './types';
import {
  createGameCompletionStore,
  createPlayerSeasonStatsStore,
  createSeasonRecordStore,
} from '../../domains/season/recordGameResult/drizzleSeasonStores';
import { recordGameResult } from '../../domains/season/recordGameResult/recordGameResult';
import { rosterOf } from '../../repositories/roster/rosterOf';
import { rosterScopeOfSeason } from '../../repositories/roster/rosterScopeOfSeason';
import { DrizzlePlayerStatsRepository } from '../../repositories/stats/drizzlePlayerStatsRepository';
import { DrizzleTeamStatsRepository } from '../../repositories/stats/drizzleTeamStatsRepository';
import { LiveGameStatsService } from '../stats/liveGameStatsService';
import { computeTeamGameStatsFromPlays } from '../stats/teamGameStatsCalculator';

/**
 * Finalizes a game played play-by-play (user live game or background worker).
 *
 * Single, idempotent completion path so every game — no matter how it was
 * simulated — ends up with the same bookkeeping:
 *  1. game row marked completed with the final score
 *  2. both teams' season records updated (standings stay fresh mid-week)
 *  3. player season stats aggregated from the game's plays (incremental,
 *     so totals accumulate week over week)
 *  4. per-game team box score (yards, TDs, turnovers, field goals) derived
 *     from that same play log, so it can never drift from the player stats
 *
 * Steps 1–2 delegate to the season domain's `recordGameResult` — the single
 * writer the instant/MatchEngine path also uses, so score → standings math is
 * identical across every engine. Player and team stats here are both sourced
 * from the saved plays (the live path's own source of truth), not from
 * whatever the frontend happens to still have in memory.
 *
 * Games already completed are skipped, which makes retries safe and prevents
 * double counting. Everything runs in one transaction, so a failure leaves the
 * game as it was. The instant-sim path (MatchEngine) reaches the same
 * `recordGameResult` writer directly from `SimulationService`.
 */
export async function finalizeGame(
  gameId: string,
  finalScore: FinalScore | undefined,
  database: Database
): Promise<FinalizeGameResult> {
  return database.transaction((tx) => finalizeInTransaction(tx, gameId, finalScore));
}

async function finalizeInTransaction(
  db: Database,
  gameId: string,
  finalScore?: FinalScore
): Promise<FinalizeGameResult> {
  const gameRows = await db.select().from(games).where(eq(games.id, gameId)).limit(1);
  const game = gameRows[0];
  if (!game) return { finalized: false, reason: 'not_found' };
  if (game.status === 'completed') return { finalized: false, reason: 'already_completed' };

  const homeScore = finalScore?.home ?? game.homeScore;
  const awayScore = finalScore?.away ?? game.awayScore;

  const recorded = await recordGameResult(
    {
      gameStore: createGameCompletionStore(db),
      recordStore: createSeasonRecordStore(db),
      playerStatsStore: createPlayerSeasonStatsStore(db),
    },
    {
      gameId,
      seasonId: game.seasonId,
      homeTeamId: game.homeTeamId,
      awayTeamId: game.awayTeamId,
      finalScore: { home: homeScore, away: awayScore },
    }
  );
  // Another finalization completed the game between the read above and the claim.
  if (!recorded.recorded)
    return { finalized: false, reason: recorded.reason ?? 'already_completed' };

  const gamePlays = await db.select().from(plays).where(eq(plays.gameId, gameId));
  if (gamePlays.length > 0) {
    const roster = rosterOf(db, await rosterScopeOfSeason(db, game.seasonId));
    const [homePlayers, awayPlayers] = await Promise.all([
      db.select().from(roster).where(eq(roster.teamId, game.homeTeamId)),
      db.select().from(roster).where(eq(roster.teamId, game.awayTeamId)),
    ]);

    const statsService = new LiveGameStatsService(
      new DrizzlePlayerStatsRepository(db),
      new DrizzleTeamStatsRepository(db)
    );

    // A playoff game's player stats stay in its box score, out of the season totals.
    if (game.playoffRound === null) {
      await statsService.calculatePlayerStatsFromPlays(
        gameId,
        gamePlays,
        homePlayers,
        awayPlayers,
        game.homeTeamId,
        game.awayTeamId,
        game.seasonId
      );
    }

    const teamTotals = computeTeamGameStatsFromPlays(gamePlays, game.homeTeamId, game.awayTeamId);
    await db.insert(teamGameStats).values([
      { id: uuidv4(), gameId, teamId: game.homeTeamId, ...teamTotals.home },
      { id: uuidv4(), gameId, teamId: game.awayTeamId, ...teamTotals.away },
    ]);
  }

  return { finalized: true };
}
