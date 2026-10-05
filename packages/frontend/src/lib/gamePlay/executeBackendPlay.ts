/**
 * Execute a play via the backend API using the NFL-realistic simulation engine.
 *
 * Ported VERBATIM from `lib/gamePlay.tsx` (only the import paths changed) so
 * the engine owns its own copy and the monolith can be deleted in Plan 04-07
 * without touching play resolution. Do not "improve" this while the cutover is
 * in flight — behavior must stay byte-for-byte equivalent.
 */

import type {
  SimulationGameState,
  SimulationEvent,
  PlayOutcome,
} from '@endzone/shared/types/simulation';

import type { TeamInfo } from './types';

export async function executeBackendPlay(
  gameId: string,
  playType: 'auto' | 'run' | 'pass' | 'punt' | 'field_goal',
  tacticalDecision: 'punt' | 'field_goal' | 'go_for_it' | undefined,
  homeTeam: TeamInfo,
  awayTeam: TeamInfo,
  possession: { teamId: string; isHome: boolean }
): Promise<{
  event: SimulationEvent;
  outcome: PlayOutcome;
  newState: SimulationGameState;
} | null> {
  try {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

    const response = await fetch(`${apiUrl}/simulation/game/${gameId}/play`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playType, tacticalDecision }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      if (errorData.isGameOver) {
        console.log('[GamePlay] Backend reported game is over');
        return null;
      }
      throw new Error(errorData.error || 'Play execution failed');
    }

    const data = await response.json();

    if (!data.success || !data.data) {
      throw new Error('Invalid response from backend');
    }

    const { play, gameState, nextDown } = data.data;

    // Get team information from backend response (fallback to frontend data if not available)
    const offensiveTeam = possession.isHome ? homeTeam : awayTeam;
    const teamAbbr = play.teamAbbreviation || offensiveTeam.abbreviation;
    const playerName = play.playerName;

    // Generate description with player name and team info
    const generateDescription = (playData: typeof play): string => {
      const { playType, result, yardsGained, distance, points } = playData;

      // Scoring plays
      if (points > 0) {
        if (playType === 'field_goal') {
          // FIX: Backend returns 'field_goal' for successful field goals, not 'field_goal_good'
          return `${result === 'field_goal' ? 'Field goal is GOOD!' : 'Field goal is NO GOOD!'}`;
        }
        // Touchdown with player name
        if (playerName) {
          return `${playerName} (${teamAbbr}) scores a TOUCHDOWN!`;
        }
        return `${teamAbbr} scores a TOUCHDOWN!`;
      }

      // Punt
      if (playType === 'punt') {
        return `${teamAbbr} punts ${yardsGained} yards`;
      }

      // Field goal miss
      if (playType === 'field_goal') {
        return `Field goal is NO GOOD`;
      }

      // Regular plays - use player name if available
      if (playType === 'run') {
        const runVariations =
          yardsGained <= 0
            ? [`stuffed for no gain`, `tackled in the backfield`, `stopped for a loss`]
            : yardsGained <= 3
              ? [
                  `runs for ${yardsGained} yards`,
                  `short gain of ${yardsGained} yards`,
                  `pushes forward for ${yardsGained} yards`,
                ]
              : yardsGained <= 10
                ? [
                    `runs for ${yardsGained} yards`,
                    `rushes for ${yardsGained} yards`,
                    `finds a hole for ${yardsGained} yards`,
                  ]
                : [
                    `breaks loose for ${yardsGained} yards!`,
                    `big run of ${yardsGained} yards!`,
                    `explodes through for ${yardsGained} yards!`,
                  ];

        const baseDesc = runVariations[Math.floor(Math.random() * runVariations.length)];
        if (playerName) {
          return `${playerName} (${teamAbbr}) ${baseDesc}${yardsGained >= distance && yardsGained > 0 ? ' - FIRST DOWN!' : ''}`;
        }
        return `${teamAbbr} ${baseDesc}${yardsGained >= distance && yardsGained > 0 ? ' - FIRST DOWN!' : ''}`;
      } else if (playType === 'pass') {
        if (result === 'incomplete') {
          const incompleteVariations = [
            'pass incomplete',
            'pass falls incomplete',
            'overthrown, incomplete',
          ];
          if (playerName) {
            return `${playerName} (${teamAbbr}) ${incompleteVariations[Math.floor(Math.random() * incompleteVariations.length)]}`;
          }
          return `${teamAbbr} ${incompleteVariations[Math.floor(Math.random() * incompleteVariations.length)]}`;
        } else if (yardsGained <= 0) {
          if (playerName) {
            return `${playerName} (${teamAbbr}) sacked for ${Math.abs(yardsGained)}`;
          }
          return `${teamAbbr} sacked for ${Math.abs(yardsGained)}`;
        } else {
          const passVariations =
            yardsGained <= 10
              ? [
                  `complete for ${yardsGained} yards`,
                  `short pass for ${yardsGained} yards`,
                  `finds receiver for ${yardsGained} yards`,
                ]
              : yardsGained <= 20
                ? [
                    `complete for ${yardsGained} yards`,
                    `connects for ${yardsGained} yards`,
                    `pass complete for ${yardsGained} yards`,
                  ]
                : [
                    `deep pass complete for ${yardsGained} yards!`,
                    `bombs it for ${yardsGained} yards!`,
                    `huge gain of ${yardsGained} yards!`,
                  ];

          const baseDesc = passVariations[Math.floor(Math.random() * passVariations.length)];
          if (playerName) {
            return `${playerName} (${teamAbbr}) ${baseDesc}${yardsGained >= distance ? ' - FIRST DOWN!' : ''}`;
          }
          return `${teamAbbr} ${baseDesc}${yardsGained >= distance ? ' - FIRST DOWN!' : ''}`;
        }
      }

      return `${teamAbbr} ${playType}: ${yardsGained} yards`;
    };

    // Use backend description if available, otherwise generate one
    const betterDescription = play.description || generateDescription(play);

    // Map backend response to frontend SimulationEvent format
    // Add team abbreviation to time display (e.g., "Q1 14:37 TB")
    const timeWithTeam = `${play.quarter > 4 ? 'OT' : 'Q' + play.quarter} ${play.time} ${teamAbbr}`;

    const event: SimulationEvent = {
      timestamp: Date.now(),
      gameId,
      quarter: play.quarter,
      time: timeWithTeam, // Use time with team abbreviation
      eventType: play.points > 0 ? 'scoring' : 'play',
      description: betterDescription,
      details: {
        playType: play.playType,
        result: play.result,
        yardsGained: play.yardsGained,
        points: play.points,
        isScoring: play.points > 0,
        down: play.down,
        distance: play.distance,
        yardLine: play.yardLine,
        fieldPosition: nextDown.fieldPosition, // ✅ Usa nextDown.fieldPosition
        offenseTeamId: possession.teamId,
      },
    };

    // Map backend response to frontend PlayOutcome format
    const outcome: PlayOutcome = {
      playType: play.playType,
      result: play.result,
      yardsGained: play.yardsGained,
      isFirstDown: play.yardsGained >= play.distance,
      isTurnover: ['turnover', 'interception', 'fumble'].includes(play.result),
      isScoring: play.points > 0,
      pointsScored: play.points,
      description: betterDescription,
      timeElapsed: 0, // Backend handles time
      offenseTeamId: possession.teamId,
      offenseTeamAbbreviation: offensiveTeam.abbreviation, // Use frontend team abbreviation to match colors
      offenseTeamPrimaryColor: offensiveTeam.primaryColor,
      offenseTeamSecondaryColor: offensiveTeam.secondaryColor,
    };

    // Add outcome to details for filtering
    event.details.outcome = outcome;

    // Map backend response to frontend SimulationGameState format
    const [timeMinutes, timeSeconds] = gameState.timeRemaining.split(':');
    const timeRemaining = parseInt(timeMinutes) * 60 + parseInt(timeSeconds);

    const newState: SimulationGameState = {
      gameId,
      homeTeamId: '',
      awayTeamId: '',
      receivingTeamId: '',
      phase: gameState.isCompleted ? 'game_over' : 'normal_play',
      score: {
        home: gameState.homeScore,
        away: gameState.awayScore,
        homeByQuarter: [0, 0, 0, 0, 0], // Backend doesn't track this
        awayByQuarter: [0, 0, 0, 0, 0],
      },
      possession: {
        teamId: gameState.possession === 'home' ? 'home' : 'away',
        isHome: gameState.possession === 'home',
        driveNumber: 1,
        drivePlays: 0,
        driveYards: 0,
        driveStartTime: timeRemaining,
        driveStartYardLine: nextDown.yardLine,
      },
      downAndDistance: {
        down: nextDown.down as 1 | 2 | 3 | 4,
        distance: nextDown.distance,
        lineOfScrimmage: nextDown.yardLine,
        firstDownMarker: Math.min(100, nextDown.yardLine + 10),
      },
      clock: {
        quarter: gameState.quarter as 1 | 2 | 3 | 4,
        timeRemaining,
        playClockRemaining: 40,
        isRunning: !gameState.isCompleted,
      },
      homeTimeouts: 3,
      awayTimeouts: 3,
      homeChallenges: 2,
      awayChallenges: 2,
      isKickoff: false,
    };

    console.log('[GamePlay] ✅ Play executed via backend:', play.description);

    return { event, outcome, newState };
  } catch (error) {
    console.error('[GamePlay] Failed to execute play via backend:', error);
    return null;
  }
}
