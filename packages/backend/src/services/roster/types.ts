import type { Player, Team } from '@endzone/shared';

import type { LeagueRules } from '@/db/schema/leagueRules';

export interface RosterOptions {
  teamId: string;
  includeSalary?: boolean;
  includeCounts?: boolean;
}

export interface LineupUpdate {
  starterIds?: string[];
  depthChart?: Record<string, number>;
}

export interface RosterCounts {
  total: number;
  active: number;
  inactive: number;
  injuredReserve: number;
  practiceSquad: number;
  maxActive: number;
  maxPracticeSquad: number;
}

export type GroupedRoster = {
  all: Player[];
  active: Player[];
  inactive: Player[];
  injuredReserve: Player[];
  practiceSquad: Player[];
};

export type SalaryCapDetails = {
  teamCap: number;
  totalSalary: number;
  capSpace: number;
  capUsagePercent: string;
};

export type TeamRosterResult = {
  team: Team;
  roster: GroupedRoster;
  rosterCounts?: RosterCounts;
  salaryCap?: SalaryCapDetails;
};

export type RosterRules = Pick<
  LeagueRules,
  'salaryCap' | 'activeRosterLimit' | 'practiceSquadLimit'
>;
