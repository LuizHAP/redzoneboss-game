import type { Team as DbTeam } from '@endzone/database/schema/teams';
import type { Player, Team } from '@endzone/shared';

import type { GroupedRoster, RosterCounts, RosterRules } from './types';

import { NotFoundError } from '@/middleware/errorHandler';

export const emptyRoster: GroupedRoster = {
  all: [],
  active: [],
  inactive: [],
  injuredReserve: [],
  practiceSquad: [],
};

export function emptyCounts(rules: RosterRules): RosterCounts {
  return {
    total: 0,
    active: 0,
    inactive: 0,
    injuredReserve: 0,
    practiceSquad: 0,
    maxActive: rules.activeRosterLimit,
    maxPracticeSquad: rules.practiceSquadLimit,
  };
}

export function groupPlayersByStatus(players: Player[]): GroupedRoster {
  return {
    all: players,
    active: players.filter((p) => p.status === 'active'),
    inactive: players.filter((p) => p.status === 'inactive'),
    injuredReserve: players.filter((p) => p.status === 'injured_reserve'),
    practiceSquad: players.filter((p) => p.status === 'practice_squad'),
  };
}

export function calculateRosterCounts(players: Player[], rules: RosterRules): RosterCounts {
  const grouped = groupPlayersByStatus(players);
  return {
    total: players.length,
    active: grouped.active.length,
    inactive: grouped.inactive.length,
    injuredReserve: grouped.injuredReserve.length,
    practiceSquad: grouped.practiceSquad.length,
    maxActive: rules.activeRosterLimit,
    maxPracticeSquad: rules.practiceSquadLimit,
  };
}

export function calculateSalaryInfo(roster: Player[], rules: RosterRules) {
  const totalSalary = roster.reduce((sum, p) => sum + (p.salary ?? 0), 0);
  return {
    totalSalary,
    capSpace: rules.salaryCap - totalSalary,
    capUsagePercent: ((totalSalary / rules.salaryCap) * 100).toFixed(2),
  };
}

export function formatTeam(teamFromDb: DbTeam | null): Team {
  if (!teamFromDb) throw NotFoundError('Team not found');
  return { ...teamFromDb, logoUrl: teamFromDb.logoUrl || '' };
}

export function mapPlayerContracts(players: Player[]) {
  return players.map((p) => ({
    id: p.id,
    firstName: p.firstName,
    lastName: p.lastName,
    position: p.position,
    salary: p.salary ?? 0,
    contractYears: p.contractYears,
    status: p.status,
  }));
}

export function mapTopSalaries(players: Player[]) {
  return players.slice(0, 5).map((p) => ({
    id: p.id,
    firstName: p.firstName,
    lastName: p.lastName,
    position: p.position,
    salary: p.salary ?? 0,
  }));
}

export function groupByPosition(players: Player[]): Record<string, Player[]> {
  const result: Record<string, Player[]> = {};
  players.forEach((p) => {
    if (!result[p.position]) result[p.position] = [];
    result[p.position]!.push(p);
  });
  return result;
}
