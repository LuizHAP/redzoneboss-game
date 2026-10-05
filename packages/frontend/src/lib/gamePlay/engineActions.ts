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

import type { BackgroundGame } from './types';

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
 * resetting the user's game first if it was left in progress.
 *
 * Never throws: any failure inside the week-games fetch chain is logged and
 * yields an empty scoreboard with week 1, matching the monolith.
 */
export async function loadGameInitialization(
  gameId: string
): Promise<{ weekGames: BackgroundGame[]; currentWeek: number }> {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
  let weekGames: BackgroundGame[] = [];
  let currentWeek = 1;

  try {
    // Get current season to know the week
    const seasonResponse = await fetch(`${apiUrl}/schedule/season/current`);

    if (seasonResponse.ok) {
      const seasonData = await seasonResponse.json();
      const season = seasonData.success ? seasonData.data.season : seasonData;
      currentWeek = season.currentWeek;

      // Check if the user's game is already in progress and needs reset
      const gameResponse = await fetch(`${apiUrl}/games/${gameId}`);

      if (gameResponse.ok) {
        const gameData = await gameResponse.json();

        if (gameData.success && gameData.data) {
          const userGame = gameData.data;

          // If game is already in progress, reset it so user can start fresh
          if (userGame.status === 'in_progress' || userGame.status === 'completed') {
            console.log(
              '[GamePlay] Game is already in progress/completed, resetting for fresh start...'
            );
            await fetch(`${apiUrl}/schedule/game/${gameId}/reset`, { method: 'POST' });
          }
        }
      }

      // Get all games for the current week (after potential reset)
      const weekGamesResponse = await fetch(`${apiUrl}/schedule/week/${currentWeek}`);

      if (weekGamesResponse.ok) {
        const weekGamesData = await weekGamesResponse.json();
        console.log('[GamePlay] Week games response:', weekGamesData);

        // Extract games array from the response
        const gamesData = weekGamesData.success ? weekGamesData.data : weekGamesData;
        const games = gamesData.games || gamesData; // Handle both formats
        console.log('[GamePlay] Games extracted:', games);

        // Fetch team info for each game (excluding user's game) and build BackgroundGame objects
        const gamesWithTeams = await Promise.all(
          games
            .filter((game: { id: string }) => game.id !== gameId) // Exclude user's game
            .map(
              async (game: {
                id: string;
                homeTeamId: string;
                awayTeamId: string;
                status: string;
                homeScore?: number;
                awayScore?: number;
              }) => {
                try {
                  const [homeTeamRes, awayTeamRes] = await Promise.all([
                    fetch(`${apiUrl}/franchises/${game.homeTeamId}`),
                    fetch(`${apiUrl}/franchises/${game.awayTeamId}`),
                  ]);

                  const homeTeamData = homeTeamRes.ok ? await homeTeamRes.json() : null;
                  const awayTeamData = awayTeamRes.ok ? await awayTeamRes.json() : null;

                  const homeTeamInfo = homeTeamData?.success ? homeTeamData.data : null;
                  const awayTeamInfo = awayTeamData?.success ? awayTeamData.data : null;

                  if (!homeTeamInfo || !awayTeamInfo) return null;

                  return {
                    id: game.id,
                    homeTeamId: game.homeTeamId,
                    awayTeamId: game.awayTeamId,
                    homeTeamName: `${homeTeamInfo.city} ${homeTeamInfo.name}`,
                    homeTeamAbbr: homeTeamInfo.abbreviation,
                    awayTeamName: `${awayTeamInfo.city} ${awayTeamInfo.name}`,
                    awayTeamAbbr: awayTeamInfo.abbreviation,
                    homeScore: game.homeScore || 0,
                    awayScore: game.awayScore || 0,
                    status: game.status as 'scheduled' | 'in_progress' | 'completed',
                  } as BackgroundGame;
                } catch (err) {
                  console.error('[GamePlay] Error fetching team info for game:', err);
                  return null;
                }
              }
            )
        );

        weekGames = gamesWithTeams.filter((g): g is BackgroundGame => g !== null);
      }
    }
  } catch (err) {
    console.error('[GamePlay] Error fetching week games:', err);
    // Continue with empty week games
  }

  return { weekGames, currentWeek };
}
