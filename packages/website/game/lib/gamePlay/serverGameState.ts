import type { GameLevelsView } from '@endzone/league/services/teamAggressiveness/types';
import type { SimulationGameState } from '@endzone/shared/types/simulation';

import { scoreFromServer, type ServerScore } from './scoreFromServer';

/** A live game's score, clock and ball as the server sends them after a play or on a read. */
export interface ServerGameState extends ServerScore {
  quarter: number;
  timeRemaining: string;
  possession: 'home' | 'away';
  isCompleted: boolean;
  homeTimeouts?: number;
  awayTimeouts?: number;
  aggressiveness?: GameLevelsView;
}

/** The next snap's down, distance and spot, in the offense's yard lines. */
export interface ServerNextDown {
  down: number;
  distance: number;
  yardLine: number;
  fieldPosition?: string;
}

/** The live game as the screen keeps it, from the situation the server sent. */
export function simulationStateOf(
  gameId: string,
  gameState: ServerGameState,
  nextDown: ServerNextDown,
  teamId: (side: 'home' | 'away') => string
): SimulationGameState {
  const [timeMinutes = '0', timeSeconds = '0'] = gameState.timeRemaining.split(':');
  const timeRemaining = parseInt(timeMinutes) * 60 + parseInt(timeSeconds);

  return {
    gameId,
    homeTeamId: '',
    awayTeamId: '',
    receivingTeamId: '',
    phase: gameState.isCompleted ? 'game_over' : 'normal_play',
    score: scoreFromServer(gameState),
    possession: {
      teamId: teamId(gameState.possession),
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
      firstDownMarker: Math.min(100, nextDown.yardLine + nextDown.distance),
    },
    clock: {
      quarter: gameState.quarter as 1 | 2 | 3 | 4,
      timeRemaining,
      playClockRemaining: 40,
      isRunning: !gameState.isCompleted,
    },
    homeTimeouts: gameState.homeTimeouts ?? 3,
    awayTimeouts: gameState.awayTimeouts ?? 3,
    homeChallenges: 2,
    awayChallenges: 2,
    isKickoff: false,
  };
}
