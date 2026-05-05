import type { Player, Team } from '@endzone/shared';

import { RosterValidationError } from './RosterService';
import type { GroupedRoster, RosterCounts } from './types';

import type { Team as DbTeam } from '@/db/schema/teams';

const SALARY_CAP = { TEAM_CAP: 255400000 };
const ROSTER_LIMITS = { ACTIVE_ROSTER: 53, PRACTICE_SQUAD: 16 };

export const emptyRoster: GroupedRoster = {
  all: [],
  active: [],
  inactive: [],
  injuredReserve: [],
  practiceSquad: [],
};

export const emptyCounts: RosterCounts = {
  total: 0,
  active: 0,
  inactive: 0,
  injuredReserve: 0,
  practiceSquad: 0,
  maxActive: ROSTER_LIMITS.ACTIVE_ROSTER,
  maxPracticeSquad: ROSTER_LIMITS.PRACTICE_SQUAD,
};

export function groupPlayersByStatus(players: Player[]): GroupedRoster {
  return {
    all: players,
    active: players.filter((p) => p.status === 'active'),
    inactive: players.filter((p) => p.status === 'inactive'),
    injuredReserve: players.filter((p) => p.status === 'injured_reserve'),
    practiceSquad: players.filter((p) => p.status === 'practice_squad'),
  };
}

export function calculateRosterCounts(players: Player[]): RosterCounts {
  const grouped = groupPlayersByStatus(players);
  return {
    total: players.length,
    active: grouped.active.length,
    inactive: grouped.inactive.length,
    injuredReserve: grouped.injuredReserve.length,
    practiceSquad: grouped.practiceSquad.length,
    maxActive: ROSTER_LIMITS.ACTIVE_ROSTER,
    maxPracticeSquad: ROSTER_LIMITS.PRACTICE_SQUAD,
  };
}

export function calculateSalaryInfo(roster: Player[]) {
  const totalSalary = roster.reduce((sum, p) => sum + (p.salary ?? 0), 0);
  return {
    totalSalary,
    capSpace: SALARY_CAP.TEAM_CAP - totalSalary,
    capUsagePercent: ((totalSalary / SALARY_CAP.TEAM_CAP) * 100).toFixed(2),
  };
}

export function formatTeam(teamFromDb: DbTeam | null): Team {
  if (!teamFromDb) throw new RosterValidationError('Team not found');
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
