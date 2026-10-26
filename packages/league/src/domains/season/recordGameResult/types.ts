import type { StatType } from '../../../services/playerStatsTracker/types';

/**
 * Domain types and ports for recording a completed game's result into a season.
 *
 * This is the single source of truth for turning a finished game's score into
 * (a) the game row's completion, (b) both teams' season record (standings), and
 * (c) player season stats — no matter which engine produced the game (instant
 * MatchEngine, live user game, or background worker).
 *
 * The orchestrators depend only on the ports below (Dependency Inversion); the
 * Drizzle-backed implementations live in `drizzleSeasonStores.ts`.
 */

/** Final score of a game, home vs away. */
export interface GameFinalScore {
  home: number;
  away: number;
}

/**
 * The change a single game applies to one team's season record. Deltas, not
 * absolutes, so they can be summed incrementally as each game completes.
 */
export interface TeamRecordDelta {
  teamId: string;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
}

/** Season stat-column increments for one player, keyed by stat type. */
export interface PlayerSeasonUpdate {
  playerId: string;
  updates: Partial<Record<StatType, number>>;
}

/** A completed game, as needed to replay its record during a full recalc. */
export interface CompletedGameRecord {
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  playoffRound?: string | null;
}

export interface RecordGameResultInput {
  gameId: string;
  seasonId: string;
  homeTeamId: string;
  awayTeamId: string;
  finalScore: GameFinalScore;
  /** Player season-stat increments (instant path). Omitted by the live path,
   *  which sources player stats from persisted plays separately. */
  playerSeasonUpdates?: PlayerSeasonUpdate[];
  /** Extra game-row fields to set on completion (e.g. quarter, timeRemaining). */
  extraGameFields?: Record<string, unknown>;
}

export interface RecordGameResultOutcome {
  recorded: boolean;
  reason?: 'already_completed' | 'not_found';
}

// ── Ports ─────────────────────────────────────────────────────────────────

/**
 * Reads a game's completion status and marks it completed with its final score. `markCompleted`
 * returns false when the game was already completed, so only one of two racing callers records it.
 */
export interface GameCompletionStore {
  getStatus(gameId: string): Promise<{ status: string; playoffRound?: string | null } | null>;
  markCompleted(
    gameId: string,
    score: GameFinalScore,
    extraFields?: Record<string, unknown>
  ): Promise<boolean>;
}

/** Applies/resets team season records (the standings source). */
export interface SeasonRecordStore {
  applyTeamRecordDelta(seasonId: string, delta: TeamRecordDelta): Promise<void>;
  resetSeason(seasonId: string): Promise<void>;
  listCompletedGames(seasonId: string): Promise<CompletedGameRecord[]>;
}

/** Accumulates player season stats. */
export interface PlayerSeasonStatsStore {
  incrementGamesPlayed(playerId: string, seasonId: string): Promise<void>;
  addSeasonStats(
    playerId: string,
    seasonId: string,
    updates: Partial<Record<StatType, number>>
  ): Promise<void>;
}

/** Dependencies for {@link recordGameResult}. */
export interface RecordGameResultDeps {
  gameStore: GameCompletionStore;
  recordStore: Pick<SeasonRecordStore, 'applyTeamRecordDelta'>;
  playerStatsStore: PlayerSeasonStatsStore;
}

/** Dependencies for a full-season recalc. */
export interface RecalculateSeasonDeps {
  recordStore: SeasonRecordStore;
}
