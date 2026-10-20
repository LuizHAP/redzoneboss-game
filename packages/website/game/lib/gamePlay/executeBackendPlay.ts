/**
 * Execute a play via the backend API using the NFL-realistic simulation engine.
 */

import type {
  SimulationGameState,
  SimulationEvent,
  PlayOutcome,
} from '@endzone/shared/types/simulation';

import { callGameAction } from './callGameAction';
import { fieldHighlightsOf } from './fieldHighlights';
import { kickReturnYards } from './kickReturnYards';
import type { LiveStatusGame } from './mergeLiveStatus';
import { simulationStateOf, type ServerGameState, type ServerNextDown } from './serverGameState';
import type { FieldHighlight, LiveFollowUpPlay, LivePlay, TeamInfo } from './types';

import { fieldPositionLabel } from '@game/lib/fieldPositionLabel';
import { playSnap } from '@game/server/actions/games/playSnap';

// A play takes the server a few milliseconds; past this the game pauses for a retry instead
// of waiting on a request that may never come back
const PLAY_TIMEOUT_MS = 15_000;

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
    }
  | { kind: 'game_over' }
  | { kind: 'stale'; currentSnap: number }
  | { kind: 'failed'; message: string };

/** A kickoff's return, read from its path, for the play-by-play's "RET 30" */
function returnOf(followUp: LiveFollowUpPlay): { returnYards?: number } {
  const returnYards = kickReturnYards(followUp.path);
  return returnYards === undefined ? {} : { returnYards };
}

export async function executeBackendPlay(
  gameId: string,
  playType: 'auto' | 'run' | 'pass' | 'punt' | 'field_goal',
  tacticalDecision: 'punt' | 'field_goal' | 'go_for_it' | undefined,
  homeTeam: TeamInfo,
  awayTeam: TeamInfo,
  possession: { teamId: string; isHome: boolean },
  snap: number | null
): Promise<BackendPlayResult> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooSlow = new Promise<'too_slow'>((resolve) => {
    timer = setTimeout(() => resolve('too_slow'), PLAY_TIMEOUT_MS);
  });
  try {
    const answer = await Promise.race([
      callGameAction(() =>
        playSnap({
          gameId,
          playType,
          ...(tacticalDecision === undefined ? {} : { tacticalDecision }),
          ...(snap === null ? {} : { snap }),
        })
      ),
      tooSlow,
    ]);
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
      eventType: play.points > 0 ? 'scoring' : play.isTurnover ? 'turnover' : 'play',
      description: betterDescription,
      details: {
        playType: play.playType,
        result: play.result,
        yardsGained: play.yardsGained,
        points: play.points,
        isScoring: play.points > 0,
        isSack: play.isSack,
        down: play.down,
        distance: play.distance,
        yardLine: play.yardLine,
        fieldPosition: fieldPositionLabel(play.yardLine),
        offenseTeamId: possession.teamId,
        ...(play.scoringTeam ? { scoringTeamId: teamId(play.scoringTeam) } : {}),
        highlight: play.highlight,
      },
    };

    // Map backend response to frontend PlayOutcome format
    const outcome: PlayOutcome = {
      playType: play.playType as PlayOutcome['playType'],
      result: play.result as PlayOutcome['result'],
      yardsGained: play.yardsGained,
      isFirstDown: play.isFirstDown,
      isTurnover: play.isTurnover,
      isScoring: play.points > 0,
      pointsScored: play.points,
      ...(play.scoringTeam ? { scoringTeamId: teamId(play.scoringTeam) } : {}),
      description: betterDescription,
      timeElapsed: 0, // Backend handles time
      offenseTeamId: possession.teamId,
      offenseTeamAbbreviation: offensiveTeam.abbreviation, // Use frontend team abbreviation to match colors
      offenseTeamPrimaryColor: offensiveTeam.primaryColor,
      offenseTeamSecondaryColor: offensiveTeam.secondaryColor,
    };

    // Add outcome to details for filtering
    event.details.outcome = outcome;

    const newState = simulationStateOf(gameId, gameState, nextDown, teamId);

    const followUpEvents = followUps.map(
      (followUp): SimulationEvent => ({
        timestamp: Date.now(),
        gameId,
        quarter: gameState.quarter,
        time: `${gameState.quarter > 4 ? 'OT' : 'Q' + gameState.quarter} ${gameState.timeRemaining}`,
        eventType: followUp.points > 0 ? 'scoring' : 'play',
        description: followUp.description,
        details: {
          playType: followUp.playType,
          result: followUp.result,
          points: followUp.points,
          isScoring: followUp.points > 0,
          offenseTeamId: teamId(followUp.team),
          ...(followUp.scoringTeam ? { scoringTeamId: teamId(followUp.scoringTeam) } : {}),
          highlight: followUp.highlight,
          ...returnOf(followUp),
        },
      })
    );

    console.log('[GamePlay] ✅ Play executed via backend:', play.description);

    return {
      kind: 'played',
      event,
      outcome,
      newState,
      followUpEvents,
      highlights: fieldHighlightsOf(play, followUps, {
        quarter: gameState.quarter,
        homeScore: gameState.homeScore,
        awayScore: gameState.awayScore,
        time: gameState.timeRemaining,
        isFinal: gameState.isCompleted,
      }),
      week,
      nextSnap,
    };
  } catch (error) {
    console.error('[GamePlay] Failed to execute play via backend:', error);
    return { kind: 'failed', message: 'Could not reach the server' };
  } finally {
    clearTimeout(timer);
  }
}
