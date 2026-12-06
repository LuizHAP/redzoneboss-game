/**
 * Execute a play via the backend API using the NFL-realistic simulation engine.
 */

import type { GameLevelsView } from '@endzone/league/services/teamAggressiveness/types';
import type {
  SimulationGameState,
  SimulationEvent,
  PlayOutcome,
} from '@endzone/shared/types/simulation';

import { followUpEventsOf, injuryEventOf, playEventOf } from './backendPlayEvents';
import { fallbackPlayDescription } from './fallbackPlayDescription';
import { fieldHighlightsOf } from './fieldHighlights';
import type { LiveStatusGame } from './mergeLiveStatus';
import { requestSnap, type SnapRequest } from './requestSnap';
import { simulationStateOf, type ServerGameState, type ServerNextDown } from './serverGameState';
import type { FieldHighlight, LiveFollowUpPlay, LivePlay, TeamInfo } from './types';

import { isPresent } from '@/lib/isPresent';

/** What became of a live play: it was played, the game was already over, or it failed. */
export type BackendPlayResult =
  | {
      kind: 'played';
      event: SimulationEvent;
      outcome: PlayOutcome;
      newState: SimulationGameState;
      followUpEvents: SimulationEvent[];
      highlights: FieldHighlight[];
      week: LiveStatusGame[];
      nextSnap: number | null;
      aggressiveness: GameLevelsView | null;
    }
  | { kind: 'game_over' }
  | { kind: 'stale'; currentSnap: number }
  | { kind: 'failed'; message: string };

export async function executeBackendPlay(
  gameId: string,
  playType: SnapRequest['playType'],
  tacticalDecision: SnapRequest['tacticalDecision'],
  homeTeam: TeamInfo,
  awayTeam: TeamInfo,
  possession: { teamId: string; isHome: boolean },
  snap: number | null
): Promise<BackendPlayResult> {
  try {
    const answer = await requestSnap({ gameId, playType, tacticalDecision, snap });
    if (answer === 'too_slow') {
      return { kind: 'failed', message: 'The server took too long to answer' };
    }
    if (!answer.ok) {
      if (answer.error === 'game_over') return { kind: 'game_over' };
      if (answer.error === 'stale_snap' && answer.currentSnap !== undefined) {
        return { kind: 'stale', currentSnap: answer.currentSnap };
      }
      return { kind: 'failed', message: answer.message ?? `The play failed (${answer.error})` };
    }
    const { play, gameState, nextDown } = answer.data as {
      play: LivePlay;
      gameState: ServerGameState;
      nextDown: ServerNextDown;
    };
    const followUps: LiveFollowUpPlay[] = answer.data.followUps;
    const week: LiveStatusGame[] = answer.data.week;
    const nextSnap: number | null = answer.data.nextSnap;
    const teamId = (side: 'home' | 'away') => (side === 'home' ? homeTeam.id : awayTeam.id);

    // Get team information from backend response (fallback to frontend data if not available)
    const offensiveTeam = possession.isHome ? homeTeam : awayTeam;
    const teamAbbr = isPresent(play.teamAbbreviation)
      ? play.teamAbbreviation
      : offensiveTeam.abbreviation;
    // Use backend description if available, otherwise generate one
    const description =
      play.description || fallbackPlayDescription(play, teamAbbr, play.playerName);
    const context = { gameId, offensiveTeam, offenseTeamId: possession.teamId, teamId };
    const event = playEventOf(play, description, teamAbbr, context);

    console.log('[GamePlay] ✅ Play executed via backend:', play.description);

    return {
      kind: 'played',
      event,
      outcome: event.details.outcome as PlayOutcome,
      newState: simulationStateOf(gameId, gameState, nextDown, teamId),
      followUpEvents: [
        ...followUpEventsOf(followUps, gameState, context),
        ...(play.injuries ?? []).map((injury) =>
          injuryEventOf(
            injury,
            { quarter: gameState.quarter, clock: gameState.timeRemaining },
            gameId
          )
        ),
      ],
      highlights: fieldHighlightsOf(play, followUps, {
        quarter: gameState.quarter,
        homeScore: gameState.homeScore,
        awayScore: gameState.awayScore,
        time: gameState.timeRemaining,
        isFinal: gameState.isCompleted,
      }),
      week,
      nextSnap,
      aggressiveness: gameState.aggressiveness ?? null,
    };
  } catch (error) {
    console.error('[GamePlay] Failed to execute play via backend:', error);
    return { kind: 'failed', message: 'Could not reach the server' };
  }
}
