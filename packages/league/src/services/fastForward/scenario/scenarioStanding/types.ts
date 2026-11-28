import type { Game } from '@endzone/database/schema/games';
import type { Team } from '@endzone/database/schema/teams';
import type { PlayoffFinish } from '@endzone/shared/types/season';

import type { CareerPosition } from '../../types';

export interface ScenarioStanding {
  position: CareerPosition;
  teamId: string;
  conference: Team['conference'];
  seed: number | null;
  finish: PlayoffFinish | null;
  /** The team's game of the current week, null on a bye */
  teamGame: { id: string; status: Game['status'] } | null;
  openDismissal: boolean;
  /** Wins plus half the ties */
  winPoints: number;
  bestOtherWinPoints: number;
  lostLastGame: boolean;
  /** No game of a conference team is left in a later regular-season week */
  lastConferenceWeek: boolean;
}
