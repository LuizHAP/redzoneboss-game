import type { KickoffResult } from '@endzone/shared/types/ceremony';
import type { PlayPath } from '@endzone/shared/types/playPath';
import type { SimulationEvent, SimulationGameState } from '@endzone/shared/types/simulation';
import type { PlayHighlight } from '@endzone/shared/utils/playHighlight';

import type { GameEngineState } from './engineState';
import { openingReplayOf } from './openingReplay';
import { scoreFromServer, type ServerScore } from './scoreFromServer';

import { env } from '@game/lib/env';

type Side = 'home' | 'away';

/** The opening kickoff the server resolved, and the game's situation after it. */
export interface ServedKickoff {
  kickoff: {
    kickDistance: number;
    returnYards: number;
    isTouchback: boolean;
    isReturnTouchdown: boolean;
    startingYardLine: number;
    kickingTeam: Side;
    receivingTeam: Side;
    description: string;
    highlight?: PlayHighlight | null;
    /** In the kicking team's yard lines */
    path?: PlayPath | null;
  };
  gameState: ServerScore & {
    quarter: number;
    timeRemaining: string;
    down: number;
    distance: number;
    yardLine: number;
    possession: Side;
  };
  nextSnap?: number;
}

/** Asks the server to kick off the live game to the team the coin toss gave the ball. */
export async function executeBackendKickoff(
  gameId: string,
  receivingTeam: Side,
  snap: number | null
): Promise<ServedKickoff | null> {
  const apiUrl = env.apiUrl;
  try {
    const response = await fetch(`${apiUrl}/simulation/game/${gameId}/kickoff`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ receivingTeam, snap: snap ?? undefined }),
    });
    const body = (await response.json()) as { success?: boolean; data?: ServedKickoff };
    return response.ok && body.success === true && body.data ? body.data : null;
  } catch (error) {
    console.error('[GamePlay] Opening kickoff failed:', error);
    return null;
  }
}

function seconds(time: string): number {
  const [minutes = 0, secs = 0] = time.split(':').map(Number);
  return minutes * 60 + secs;
}

/** Shows the server's opening kickoff and starts the game from where the server has it. */
export function applyServedKickoff(prev: GameEngineState, served: ServedKickoff): GameEngineState {
  if (!prev.gameState || !prev.homeTeam || !prev.awayTeam) return prev;
  const teamId = (side: Side) => (side === 'home' ? prev.homeTeam!.id : prev.awayTeam!.id);
  const { kickoff, gameState: situation } = served;

  const kickoffResult: KickoffResult = {
    kickingTeamId: teamId(kickoff.kickingTeam),
    receivingTeamId: teamId(kickoff.receivingTeam),
    kickDistance: kickoff.kickDistance,
    // Kicked from the 35, a kick of N yards comes down at the receiving team's 65 - N.
    ballCaughtAt: 65 - kickoff.kickDistance,
    returnYards: kickoff.returnYards,
    startingYardLine: kickoff.startingYardLine,
    isTouchback: kickoff.isTouchback,
  };

  const kickoffEvent: SimulationEvent = {
    timestamp: Date.now(),
    gameId: prev.gameState.gameId,
    quarter: 1,
    time: '15:00',
    eventType: kickoff.isReturnTouchdown ? 'scoring' : 'play',
    description: kickoff.description,
    details: {
      playType: 'kickoff',
      result: kickoff.isReturnTouchdown
        ? 'return_touchdown'
        : kickoff.isTouchback
          ? 'touchback'
          : 'return',
      points: kickoff.isReturnTouchdown ? 6 : 0,
      isScoring: kickoff.isReturnTouchdown,
      yardsGained: kickoff.kickDistance,
      kickDistance: kickoff.kickDistance,
      returnYards: kickoff.returnYards,
      startingYardLine: kickoff.startingYardLine,
      isTouchback: kickoff.isTouchback,
      yardLine: 35,
    },
  };

  const receivingIsHome = kickoff.receivingTeam === 'home';
  const withPossession = (stats: GameEngineState['homeTeamStats'], receives: boolean) =>
    stats && receives ? { ...stats, possessions: stats.possessions + 1 } : stats;
  const offenseIsHome = situation.possession === 'home';

  const gameState: SimulationGameState = {
    ...prev.gameState,
    isKickoff: false,
    score: scoreFromServer(situation),
    possession: {
      teamId: teamId(situation.possession),
      isHome: offenseIsHome,
      driveNumber: 1,
      drivePlays: 0,
      driveYards: 0,
      driveStartTime: seconds(situation.timeRemaining),
      driveStartYardLine: situation.yardLine,
    },
    downAndDistance: {
      down: situation.down as 1 | 2 | 3 | 4,
      distance: situation.distance,
      lineOfScrimmage: situation.yardLine,
      firstDownMarker: Math.min(100, situation.yardLine + situation.distance),
    },
    clock: { ...prev.gameState.clock, timeRemaining: seconds(situation.timeRemaining) },
  };

  return {
    ...prev,
    ceremonyPhase: 'kickoff_result',
    kickoffResult,
    gameState,
    plays: [kickoffEvent],
    fieldHighlights: openingReplayOf(kickoff),
    homeTeamStats: withPossession(prev.homeTeamStats, receivingIsHome),
    awayTeamStats: withPossession(prev.awayTeamStats, !receivingIsHome),
  };
}
