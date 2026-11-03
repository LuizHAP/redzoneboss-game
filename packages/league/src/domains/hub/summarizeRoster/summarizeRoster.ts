import type { HubRoster, HubTopPlayer } from '@endzone/shared/types/hub';

import type { RosterPlayer } from './types';

function byOverallThenLastName(a: RosterPlayer, b: RosterPlayer): number {
  if (b.overallRating !== a.overallRating) return b.overallRating - a.overallRating;
  return a.lastName.localeCompare(b.lastName);
}

function toTopPlayer(player: RosterPlayer): HubTopPlayer {
  return {
    id: player.id,
    firstName: player.firstName,
    lastName: player.lastName,
    position: player.position,
    number: player.number,
    overall: player.overallRating,
  };
}

export function summarizeRoster(
  players: RosterPlayer[],
  salaryCap: number,
  salaryFloor: number
): HubRoster {
  const totalOverall = players.reduce((sum, p) => sum + p.overallRating, 0);
  return {
    count: players.length,
    averageOverall: players.length > 0 ? Math.round(totalOverall / players.length) : 0,
    topPlayers: [...players].sort(byOverallThenLastName).slice(0, 3).map(toTopPlayer),
    payroll: players.reduce((sum, p) => sum + p.salary, 0),
    salaryCap,
    salaryFloor,
  };
}
