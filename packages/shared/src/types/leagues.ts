export type LeagueStatus = 'lobby' | 'running' | 'complete';
export type CloseVia = 'all_ready' | 'deadline' | 'owner';

export interface LeagueSeatView {
  username: string;
  teamId: string | null;
  you: boolean;
  ready: boolean | null;
  outOfPlayoffs: boolean;
}

export interface LeagueWeekView {
  leagueId: string;
  groupId: string;
  week: number;
  deadlineAt: string | null;
  seats: LeagueSeatView[];
  own: {
    teamId: string;
    ready: boolean;
    gameState: 'unplayed' | 'inProgress' | 'final' | 'bye';
    againstHuman: boolean;
  };
  lastClose: { week: number; via: CloseVia; aiTeamIds: string[]; closedAt: string } | null;
  closing: boolean;
  champion: { teamId: string } | null;
  clubNames: Record<string, string>;
}

export interface LeagueClubView {
  teamId: string;
  name: string;
  heldBy: string | null;
}

export interface LeagueView {
  leagueId: string;
  groupId: string;
  name: string;
  code: string;
  status: LeagueStatus;
  deadlineMinutes: number;
  timeZone: string;
  owner: boolean;
  seats: LeagueSeatView[];
  clubs: LeagueClubView[];
  ownSeat: { teamId: string; playing: boolean } | null;
  hasSoloCareer: boolean;
  champion: { teamId: string } | null;
}

export type LeagueRefusalCode =
  | 'already_in_league'
  | 'club_taken'
  | 'not_enough_humans'
  | 'week_closed'
  | 'group_limit'
  | 'username_not_chosen'
  | 'not_found'
  | 'not_owner'
  | 'not_seated'
  | 'already_seated'
  | 'already_started'
  | 'admin_account'
  | 'no_solo_career'
  | 'solo_only'
  | 'human_game_live'
  | 'invalid_name'
  | 'invalid_time'
  | 'unknown_club';

export interface LeagueClubOption {
  teamId: string;
  name: string;
}
