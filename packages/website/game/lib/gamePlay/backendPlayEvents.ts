import type { PlayOutcome, SimulationEvent } from '@endzone/shared/types/simulation';

import { kickReturnYards } from './kickReturnYards';
import { periodLabel } from './periodLabel';
import type { ServerGameState } from './serverGameState';
import type { LiveFollowUpPlay, LiveInjury, LivePlay, TeamInfo } from './types';

import { fieldPositionLabel } from '@game/lib/fieldPositionLabel';

type TeamIdOf = (side: 'home' | 'away') => string;

export interface PlayEventContext {
  gameId: string;
  offensiveTeam: TeamInfo;
  offenseTeamId: string;
  teamId: TeamIdOf;
}

/** A kickoff's return, read from its path, for the play-by-play's "RET 30" */
function returnOf(followUp: LiveFollowUpPlay): { returnYards?: number } {
  const returnYards = kickReturnYards(followUp.path);
  return returnYards === undefined ? {} : { returnYards };
}

/** What the play did, as the field and the stats read it. */
export function playOutcomeOf(
  play: LivePlay,
  description: string,
  { offensiveTeam, offenseTeamId, teamId }: PlayEventContext
): PlayOutcome {
  return {
    playType: play.playType as PlayOutcome['playType'],
    result: play.result as PlayOutcome['result'],
    yardsGained: play.yardsGained,
    isFirstDown: play.isFirstDown,
    isTurnover: play.isTurnover,
    isScoring: play.points > 0,
    pointsScored: play.points,
    ...(play.scoringTeam ? { scoringTeamId: teamId(play.scoringTeam) } : {}),
    description,
    timeElapsed: 0, // Backend handles time
    offenseTeamId,
    offenseTeamAbbreviation: offensiveTeam.abbreviation, // Use frontend team abbreviation to match colors
    offenseTeamPrimaryColor: offensiveTeam.primaryColor,
    offenseTeamSecondaryColor: offensiveTeam.secondaryColor,
  };
}

/** The play's line in the play-by-play, with its outcome attached for filtering. */
export function playEventOf(
  play: LivePlay,
  description: string,
  teamAbbr: string,
  context: PlayEventContext
): SimulationEvent {
  const { gameId, offenseTeamId, teamId } = context;
  return {
    timestamp: Date.now(),
    gameId,
    quarter: play.quarter,
    // Add team abbreviation to time display (e.g., "Q1 14:37 TB")
    time: `${periodLabel(play.quarter)} ${play.time} ${teamAbbr}`,
    eventType: play.points > 0 ? 'scoring' : play.isTurnover ? 'turnover' : 'play',
    description,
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
      offenseTeamId,
      ...(play.scoringTeam ? { scoringTeamId: teamId(play.scoringTeam) } : {}),
      highlight: play.highlight,
      outcome: playOutcomeOf(play, description, context),
    },
  };
}

/** The tries and kickoffs that followed the play, each a line of its own. */
export function followUpEventsOf(
  followUps: LiveFollowUpPlay[],
  gameState: ServerGameState,
  { gameId, teamId }: PlayEventContext
): SimulationEvent[] {
  return followUps.map((followUp) => ({
    timestamp: Date.now(),
    gameId,
    quarter: gameState.quarter,
    time: `${periodLabel(gameState.quarter)} ${gameState.timeRemaining}`,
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
  }));
}

/** A hurt player's line, after the play it came on; it is not a play. */
export function injuryEventOf(
  injury: LiveInjury,
  time: { quarter: number; clock: string },
  gameId: string
): SimulationEvent {
  return {
    timestamp: Date.now(),
    gameId,
    quarter: time.quarter,
    time: `${periodLabel(time.quarter)} ${time.clock}`,
    eventType: 'injury',
    description: `${injury.playerName} is hurt (${injury.injury}) and will not return.`,
    details: {
      injury: true,
      side: injury.side,
      position: injury.position,
      weeks: injury.weeks,
      playerId: injury.playerId,
    },
  };
}
