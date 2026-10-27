import type { HubTeamSummary } from '@endzone/shared/types/hub';
import type { PlayoffRound, SeasonTransition } from '@endzone/shared/types/season';

export interface WatchedGameLine {
  id: string;
  home: HubTeamSummary;
  away: HubTeamSummary;
  homeScore: number;
  awayScore: number;
  quarter: number;
  timeRemaining: string;
  /** The side of the next play to show; null before the kickoff and after the final. */
  possession: 'home' | 'away' | null;
  status: 'scheduled' | 'in_progress' | 'completed';
}

export interface WatchedScore {
  gameId: string;
  team: 'home' | 'away';
  kind: 'touchdown' | 'field_goal' | 'safety' | 'two_point';
  quarter: number;
  time: string;
  description: string;
}

/** A playoff round as the round screen shows it, up to its clock. */
export interface WatchedRound {
  week: number;
  playoffRound: PlayoffRound;
  /** Game-clock seconds the whole round is revealed to; the next tick starts here. */
  revealedUntil: number;
  /** Past the last play of the round, overtime included. */
  endsAt: number;
  games: WatchedGameLine[];
  /** The scores this answer revealed, in clock order. */
  scoring: WatchedScore[];
  complete: boolean;
}

/** The advance a watch made to reach the next round, for the caller to report. */
export interface WatchAdvance {
  currentWeek: number;
  transition: SeasonTransition;
}

export type OpenedRound = (
  | { kind: 'round'; round: WatchedRound }
  | { kind: 'seasonComplete' }
  | { kind: 'teamPlays' }
) & { advance: WatchAdvance | null };

/** A round revealed to a clock, and whether this call reached its last final. */
export interface RevealedRound {
  round: WatchedRound;
  endedNow: boolean;
}

/** One opened game as the live broadcast reads it, in the shape of a live play's answer. */
export interface WatchedPlays {
  play: import('../backgroundGameSimulation/types').LivePlayView | null;
  followUps: import('../backgroundGameSimulation/types').FollowUpPlayView[];
  gameState: import('../backgroundGameSimulation/types').LiveGameStateView;
  nextDown: import('../backgroundGameSimulation/types').LiveGameRead['nextDown'];
  week: import('../backgroundGameSimulation/weekScoreboard').WeekScoreboardGame[];
  /** The next decided play to reveal, used as the live game's snap number; null after the final. */
  nextSnap: number | null;
  /** This call revealed the game's final play. */
  endedNow: boolean;
}
