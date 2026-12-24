import type { GameLevelsView } from '@endzone/league/services/teamAggressiveness/types';
import type { KickoffResult } from '@endzone/shared/types/ceremony';
import type { PlayPath } from '@endzone/shared/types/playPath';
import type { PlaySketch } from '@endzone/shared/types/playSketch';
import type { SimulationEvent, SimulationGameState } from '@endzone/shared/types/simulation';
import type { PlayHighlight } from '@endzone/shared/utils/playHighlight';

import { callGameAction } from './callGameAction';
import type { GameEngineState } from './engineState';
import { openingReplayOf } from './openingReplay';
import { scoreFromServer, type ServerScore } from './scoreFromServer';

import { noteGameStarted } from '@game/lib/analytics/playSession/playSessionStore';
import { askDemoKickoff } from '@game/lib/demoGame/askDemoKickoff';
import { isDemoGame } from '@game/lib/demoGame/demoGames';
import { kickoff } from '@game/server/actions/games/kickoff';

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
    sketch?: PlaySketch | null;
  };
  gameState: ServerScore & {
    quarter: number;
    timeRemaining: string;
    down: number;
    distance: number;
    yardLine: number;
    possession: Side;
    aggressiveness?: GameLevelsView;
  };
  nextSnap?: number;
}

/** Asks the server to kick off the live game to the team the coin toss gave the ball. */
export async function executeBackendKickoff(
  gameId: string,
  receivingTeam: Side,
  snap: number | null
): Promise<ServedKickoff | null> {
  try {
    const demo = isDemoGame(gameId);
    const result = await callGameAction(() =>
      demo
        ? askDemoKickoff(gameId, receivingTeam, snap)
        : kickoff({ gameId, receivingTeam, ...(snap === null ? {} : { snap }) })
    );
    if (!result.ok) return null;
    if (!demo) noteGameStarted(gameId);
    return result.data;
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
    aggressiveness: situation.aggressiveness ?? null,
    homeTeamStats: withPossession(prev.homeTeamStats, receivingIsHome),
    awayTeamStats: withPossession(prev.awayTeamStats, !receivingIsHome),
  };
}
