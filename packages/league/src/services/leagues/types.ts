import type { CloseVia } from '@endzone/shared/types/leagues';

import type { WeekGamePlayer } from '../backgroundGameSimulation/decideWeekGames/types';

export type CreateLeagueRefusal =
  | 'group_limit'
  | 'already_in_league'
  | 'admin_account'
  | 'username_not_chosen'
  | 'unknown_club';

export type CreateLeagueResult =
  | {
      status: 'created';
      group: { id: string; name: string; code: string };
      leagueId: string;
    }
  | { status: 'refused'; reason: CreateLeagueRefusal };

export interface CreateLeagueInput {
  userId: string;
  name: string;
  deadlineMinutes: number;
  timeZone: string;
  teamId: string;
  admin: boolean;
  usernameChosen: boolean;
}

export type { CloseVia };

export interface TakeClubInput {
  userId: string;
  groupId: string;
  teamId: string;
  admin: boolean;
  usernameChosen: boolean;
}

export type TakeClubRefusal =
  | 'not_found'
  | 'admin_account'
  | 'username_not_chosen'
  | 'already_started'
  | 'already_seated'
  | 'club_taken'
  | 'unknown_club';

export type TakeClubResult =
  | { status: 'taken'; humans: number; afterStart: boolean; groupId: string }
  | { status: 'refused'; reason: TakeClubRefusal };

export type StartLeagueResult =
  | { status: 'started'; humans: number; deadlineAt: string; groupId: string }
  | {
      status: 'refused';
      reason: 'not_found' | 'not_owner' | 'already_started' | 'not_enough_humans';
    };

export interface LeagueCloseDeps {
  weekPlayer: WeekGamePlayer;
  finishLiveGame(gameId: string): Promise<void>;
  simulateQuick(gameId: string): Promise<void>;
}

export interface ClosedWeek {
  week: number;
  nextWeek: number;
  via: CloseVia;
  humans: number;
  humansReady: number;
  aiTeamIds: string[];
  completed: boolean;
}

export type CloseLeagueResult =
  | { status: 'closed'; closes: ClosedWeek[] }
  | { status: 'already_closed' | 'in_progress' | 'not_running' | 'not_due' };

export type SetReadyRefusal = 'not_found' | 'not_seated' | 'week_closed';

export type SetReadyResult =
  | {
      status: 'set';
      ready: boolean;
      gamePlayed: boolean;
      groupId: string;
      closed: Extract<CloseLeagueResult, { status: 'closed' }> | null;
    }
  | { status: 'needs_confirmation'; againstHuman: boolean }
  | { status: 'refused'; reason: SetReadyRefusal };
