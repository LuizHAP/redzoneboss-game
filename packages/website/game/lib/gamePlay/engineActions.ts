/**
 * Engine load actions — the network-bound part of `initializeGame`.
 *
 * Extracted from the monolithic `GamePlayProvider.initializeGame` so the
 * engine hook keeps only the `setState` sequencing (whose ordering relative to
 * the ref resets is load-bearing). Everything here is pure async I/O with no
 * React state access, so moving it cannot change update timing.
 *
 * Behavior is VERBATIM: same endpoints, same order, same console logs, same
 * swallow-and-continue error handling.
 */

import type { TeamSimulationStats } from '@endzone/shared/types/simulation';

import { loadFinishedGame } from './loadFinishedGame';
import { readLiveGame, type SavedLiveGame } from './readLiveGame';
import type { BackgroundGame, FinishedGame } from './types';

import { env } from '@game/lib/env';

/**
 * Build the zeroed per-team stats object used at game start.
 *
 * Ported verbatim from `initializeGame`'s `initialHomeStats` literal.
 */
export function buildInitialTeamStats(teamId: string, gameId: string): TeamSimulationStats {
  return {
    teamId,
    gameId,
    totalPlays: 0,
    totalYards: 0,
    passingYards: 0,
    rushingYards: 0,
    passingAttempts: 0,
    passingCompletions: 0,
    passingTouchdowns: 0,
    rushingAttempts: 0,
    rushingTouchdowns: 0,
    receivingTouchdowns: 0,
    firstDowns: 0,
    thirdDownAttempts: 0,
    thirdDownConversions: 0,
    fourthDownAttempts: 0,
    fourthDownConversions: 0,
    redZoneAttempts: 0,
    redZoneTouchdowns: 0,
    redZoneFieldGoals: 0,
    turnovers: 0,
    penalties: 0,
    penaltyYards: 0,
    timeOfPossessionSeconds: 0,
    sacksAllowed: 0,
    sacksRecorded: 0,
    punts: 0,
    fieldGoalAttempts: 0,
    fieldGoalsMade: 0,
    possessions: 0,
    returnTouchdowns: 0,
  };
}

/**
 * Resolve the current week and the other games in it (for the scoreboard),
 * and where the server has the user's game if it was left in progress.
 *
 * Never throws: any failure inside the week-games fetch chain is logged and
 * yields an empty scoreboard with week 1, matching the monolith.
 */
interface ScheduleTeam {
  city: string;
  name: string;
  abbreviation: string;
}

/** A game as the week's schedule sends it, with both teams. */
interface WeekScheduleGame {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  status: BackgroundGame['status'];
  homeScore?: number;
  awayScore?: number;
  homeTeam?: ScheduleTeam;
  awayTeam?: ScheduleTeam;
}

export async function loadGameInitialization(gameId: string): Promise<{
  weekGames: BackgroundGame[];
  currentWeek: number;
  finishedGame: FinishedGame | null;
  liveGame: SavedLiveGame | null;
}> {
  const apiUrl = env.apiUrl;
  let weekGames: BackgroundGame[] = [];
  let currentWeek = 1;
  let finishedGame: FinishedGame | null = null;
  let liveGame: SavedLiveGame | null = null;

  try {
    // Get current season to know the week
    const seasonResponse = await fetch(`${apiUrl}/schedule/season/current`);

    if (seasonResponse.ok) {
      const seasonData = await seasonResponse.json();
      const season = seasonData.success ? seasonData.data.season : seasonData;
      currentWeek = season.currentWeek;

      const gameResponse = await fetch(`${apiUrl}/games/${gameId}`);

      if (gameResponse.ok) {
        const gameData = await gameResponse.json();

        if (gameData.success && gameData.data) {
          const userGame = gameData.data;

          // A game the server started over is at snap 0 and opens with the coin toss
          if (userGame.status === 'in_progress') {
            const saved = await readLiveGame(gameId);
            if (saved !== null && saved.nextSnap > 0) liveGame = saved;
          }
          if (userGame.status === 'completed') {
            finishedGame = await loadFinishedGame(gameId, userGame);
          }
        }
      }

      // Get all games for the current week
      const weekGamesResponse = await fetch(`${apiUrl}/schedule/week/${currentWeek}`);

      if (weekGamesResponse.ok) {
        const weekGamesData = await weekGamesResponse.json();
        console.log('[GamePlay] Week games response:', weekGamesData);

        // Extract games array from the response
        const gamesData = weekGamesData.success ? weekGamesData.data : weekGamesData;
        const games = gamesData.games || gamesData; // Handle both formats
        console.log('[GamePlay] Games extracted:', games);

        // The week's games come with both teams: no request per team
        weekGames = (games as WeekScheduleGame[])
          .filter((game) => game.id !== gameId) // Exclude user's game
          .flatMap((game) => {
            const { homeTeam, awayTeam } = game;
            if (!homeTeam || !awayTeam) return [];
            return [
              {
                id: game.id,
                homeTeamId: game.homeTeamId,
                awayTeamId: game.awayTeamId,
                homeTeamName: `${homeTeam.city} ${homeTeam.name}`,
                homeTeamAbbr: homeTeam.abbreviation,
                awayTeamName: `${awayTeam.city} ${awayTeam.name}`,
                awayTeamAbbr: awayTeam.abbreviation,
                homeScore: game.homeScore ?? 0,
                awayScore: game.awayScore ?? 0,
                status: game.status,
              },
            ];
          });
      }
    }
  } catch (err) {
    console.error('[GamePlay] Error fetching week games:', err);
    // Continue with empty week games
  }

  return { weekGames, currentWeek, finishedGame, liveGame };
}
